// providers/upstox.js — live data provider backed by the Upstox API (v2/v3).
// Implements the same interface as the sample provider:
//   - instruments master lookup (symbol → instrument_key)
//   - v3 historical daily candles
//   - nearest-expiry stock futures with open interest
//   - pre-open (full market) quotes for the gap scanner
//
// Auth uses Upstox's daily OAuth code→token flow; the access token is injected
// by the caller (read from the Token store / in-memory fallback).

import axios from 'axios';
import zlib from 'node:zlib';
import { UNIVERSE } from '../data/universe.js';

const INSTRUMENTS_URL = 'https://assets.upstox.com/market-quote/instruments/exchange/complete.json.gz';
const API = 'https://api.upstox.com';

export function createUpstoxProvider({ getToken } = {}) {
  let instrumentsBySymbol = null; // { SYMBOL: { equity, future } }
  let benchmarkKey = 'NSE_INDEX|Nifty 50';

  async function token() {
    const t = typeof getToken === 'function' ? await getToken() : null;
    if (!t) throw new Error('Upstox not connected — no access token');
    return t;
  }

  function authHeaders(t) {
    return { Authorization: `Bearer ${t}`, Accept: 'application/json' };
  }

  // Download + parse the instruments master once per process.
  async function loadInstruments() {
    if (instrumentsBySymbol) return instrumentsBySymbol;
    const res = await axios.get(INSTRUMENTS_URL, { responseType: 'arraybuffer' });
    const json = JSON.parse(zlib.gunzipSync(Buffer.from(res.data)).toString('utf8'));
    const wanted = new Set(UNIVERSE.map((s) => s.symbol));
    const map = {};
    const futures = {}; // symbol → [future instruments]
    for (const inst of json) {
      const seg = inst.segment;
      const tsym = inst.trading_symbol || inst.tradingsymbol;
      if (!tsym) continue;
      if (seg === 'NSE_EQ' && wanted.has(inst.asset_symbol || tsym) ) {
        const sym = inst.asset_symbol || tsym;
        map[sym] = map[sym] || {};
        if (inst.instrument_type === 'EQ' || !map[sym].equity) {
          map[sym].equity = inst.instrument_key;
        }
      }
      if (seg === 'NSE_FO' && inst.instrument_type === 'FUT') {
        const sym = inst.asset_symbol;
        if (sym && wanted.has(sym)) {
          (futures[sym] = futures[sym] || []).push({
            key: inst.instrument_key,
            expiry: Number(inst.expiry) || 0
          });
        }
      }
    }
    // Pick nearest (smallest future expiry timestamp in the future).
    const now = Date.now();
    for (const [sym, list] of Object.entries(futures)) {
      const upcoming = list.filter((f) => f.expiry >= now).sort((a, b) => a.expiry - b.expiry);
      const chosen = (upcoming[0] || list.sort((a, b) => a.expiry - b.expiry)[0]);
      if (chosen) {
        map[sym] = map[sym] || {};
        map[sym].future = chosen.key;
      }
    }
    instrumentsBySymbol = map;
    return map;
  }

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }
  function dateStr(daysAgo) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().slice(0, 10);
  }

  // v3 historical candles: /v3/historical-candle/{key}/days/1/{to}/{from}
  async function historical(instrumentKey, count) {
    const t = await token();
    const to = todayStr();
    const from = dateStr(Math.ceil(count * 1.6) + 10); // pad for weekends/holidays
    const url = `${API}/v3/historical-candle/${encodeURIComponent(instrumentKey)}/days/1/${to}/${from}`;
    const res = await axios.get(url, { headers: authHeaders(t) });
    const candles = res.data?.data?.candles ?? [];
    // Upstox returns newest-first: [ts, open, high, low, close, volume, oi]
    return candles
      .slice()
      .reverse()
      .slice(-count)
      .map((c) => ({
        date: String(c[0]).slice(0, 10),
        open: c[1],
        high: c[2],
        low: c[3],
        close: c[4],
        volume: c[5],
        oi: c[6] ?? 0
      }));
  }

  return {
    getName: () => 'upstox',
    isReady: async () => {
      try { await token(); return true; } catch { return false; }
    },
    requiresAuth: () => true,

    async getDailyCandles(symbol, { count = 260 } = {}) {
      const insts = await loadInstruments();
      const key = insts[symbol]?.equity;
      if (!key) throw new Error(`No equity instrument for ${symbol}`);
      return historical(key, count);
    },

    async getBenchmarkCandles({ count = 260 } = {}) {
      return historical(benchmarkKey, count);
    },

    async getDerivatives(symbol, { spotPrice, priceChangePct } = {}) {
      const insts = await loadInstruments();
      const futKey = insts[symbol]?.future;
      if (!futKey) return null;
      const fut = await historical(futKey, 3);
      if (fut.length < 2) return null;
      const last = fut[fut.length - 1];
      const prev = fut[fut.length - 2];
      const futChange = prev.close ? ((last.close - prev.close) / prev.close) * 100 : 0;
      return {
        oi: last.oi,
        prevOi: prev.oi,
        priceChangePct: priceChangePct ?? futChange,
        futPrice: last.close,
        spotPrice: spotPrice ?? last.close
      };
    },

    // Full-market quotes include the pre-open block during 09:00–09:08 IST.
    async getPreOpenQuotes(symbols) {
      const t = await token();
      const insts = await loadInstruments();
      const out = [];
      // Upstox market-quote accepts up to ~500 keys per call; batch to be safe.
      const keys = symbols
        .map((s) => ({ s, k: insts[s]?.equity }))
        .filter((x) => x.k);
      for (let i = 0; i < keys.length; i += 200) {
        const batch = keys.slice(i, i + 200);
        const param = batch.map((b) => b.k).join(',');
        try {
          const res = await axios.get(`${API}/v2/market-quote/quotes`, {
            headers: authHeaders(t),
            params: { instrument_key: param }
          });
          const data = res.data?.data ?? {};
          for (const b of batch) {
            const entry = Object.values(data).find(
              (v) => v.instrument_token === b.k || v.symbol === b.s
            );
            if (!entry) continue;
            const preOpen = entry.pre_open_market || entry.preOpenMarket || {};
            const preOpenPrice = preOpen.iep || preOpen.IEP || entry.last_price;
            out.push({
              symbol: b.s,
              preOpenPrice,
              prevClose: entry.ohlc?.close ?? entry.last_price,
              preOpenQty: preOpen.total_buy_quantity ?? null
            });
          }
        } catch (e) {
          // Skip failed batch; pre-open data is best-effort.
        }
      }
      return out;
    }
  };
}

// ── OAuth helpers (daily token flow) ──────────────────────────────────
export function upstoxLoginUrl({ apiKey, redirectUri, state = 'tradex' }) {
  const u = new URL('https://api.upstox.com/v2/login/authorization/dialog');
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('client_id', apiKey);
  u.searchParams.set('redirect_uri', redirectUri);
  u.searchParams.set('state', state);
  return u.toString();
}

export async function exchangeCodeForToken({ code, apiKey, apiSecret, redirectUri }) {
  const res = await axios.post(
    'https://api.upstox.com/v2/login/authorization/token',
    new URLSearchParams({
      code,
      client_id: apiKey,
      client_secret: apiSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code'
    }),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' } }
  );
  return res.data; // { access_token, ... }
}

export default createUpstoxProvider;
