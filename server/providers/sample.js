// providers/sample.js — deterministic synthetic data provider.
// Generates realistic-looking daily OHLCV, derivatives and pre-open quotes
// from a seeded PRNG so the dashboard is fully populated offline, with no DB,
// no network and no login. The same seed always yields the same market.

import { UNIVERSE, getBySymbol } from '../data/universe.js';

// ── Seeded PRNG (mulberry32) ────────────────────────────────────────
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// A daily seed so "today's" synthetic market is stable within a session
// but evolves day to day.
function daySeed() {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

function gaussian(rng) {
  // Box–Muller
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// Per-symbol base price anchor (keeps prices in a believable range).
function basePrice(symbol) {
  const r = mulberry32(hashString(symbol + 'price'));
  const tiers = [80, 150, 300, 650, 1200, 2500, 5500];
  const tier = tiers[Math.floor(r() * tiers.length)];
  return Math.round(tier * (0.7 + r() * 0.8));
}

/**
 * Generate a deterministic daily candle series for one symbol.
 * Embeds a randomly chosen "regime" (uptrend / base / breakout / downtrend)
 * so different patterns naturally appear across the universe.
 */
function generateSeries(symbol, count) {
  const seed = hashString(symbol) ^ daySeed();
  const rng = mulberry32(seed);
  const start = basePrice(symbol);

  // Pick a behaviour regime for this name.
  const regimeRoll = rng();
  let drift; // daily % drift
  let vol; // daily % volatility
  let contracting = false;
  if (regimeRoll < 0.28) { drift = 0.0012 + rng() * 0.0018; vol = 0.013; contracting = rng() < 0.5; } // uptrend
  else if (regimeRoll < 0.5) { drift = -0.0008 - rng() * 0.0016; vol = 0.017; } // downtrend
  else if (regimeRoll < 0.72) { drift = 0.0002; vol = 0.009; contracting = rng() < 0.6; } // base / VCP-ish
  else if (regimeRoll < 0.86) { drift = 0.0006; vol = 0.022; } // volatile
  else { drift = 0.001; vol = 0.012; contracting = true; } // coil → breakout

  const candles = [];
  let price = start;
  const baseVol = 200000 + Math.floor(rng() * 4000000);
  for (let i = 0; i < count; i++) {
    const progress = i / count;
    // Volatility contracts toward the end for "base" / "coil" names.
    const localVol = contracting ? vol * (1 - 0.5 * progress) : vol;
    const shock = gaussian(rng) * localVol;
    const dayDrift = drift + (contracting ? 0.0004 * progress : 0);
    const ret = dayDrift + shock;
    const open = price;
    let close = open * (1 + ret);
    // Occasional breakout thrust near the end for coil names.
    if (contracting && i > count - 6 && rng() < 0.4) close *= 1 + 0.01 + rng() * 0.02;
    const intraday = Math.abs(gaussian(rng)) * localVol * open;
    const high = Math.max(open, close) + intraday * (0.4 + rng() * 0.6);
    const low = Math.min(open, close) - intraday * (0.4 + rng() * 0.6);
    const volSpike = 1 + (Math.abs(ret) / vol) * 0.5 + (rng() < 0.1 ? rng() * 2 : 0);
    const volume = Math.round(baseVol * volSpike * (0.6 + rng() * 0.8));
    candles.push({
      date: dateNDaysAgo(count - 1 - i),
      open: round(open),
      high: round(high),
      low: round(Math.max(low, 1)),
      close: round(close),
      volume
    });
    price = close;
  }
  return candles;
}

function dateNDaysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function round(v) {
  return Math.round(v * 100) / 100;
}

// Cache series within a process run so repeated reads are consistent + fast.
const cache = new Map();
function seriesFor(symbol, count) {
  const key = `${symbol}:${count}`;
  if (!cache.has(key)) cache.set(key, generateSeries(symbol, count));
  return cache.get(key);
}

export function createSampleProvider() {
  return {
    getName: () => 'sample',
    isReady: () => true,
    requiresAuth: () => false,

    async getDailyCandles(symbol, { count = 260 } = {}) {
      return seriesFor(symbol, count);
    },

    async getBenchmarkCandles({ count = 260 } = {}) {
      // Synthetic NIFTY 50 proxy.
      return seriesFor('__NIFTY50__', count);
    },

    async getDerivatives(symbol, { spotPrice, priceChangePct } = {}) {
      const rng = mulberry32(hashString(symbol + 'oi') ^ daySeed());
      const meta = getBySymbol(symbol);
      const lot = meta?.lot ?? 1000;
      const baseOi = lot * (3000 + Math.floor(rng() * 60000));
      // OI change correlates loosely with price move + noise to create
      // a realistic spread of buildup quadrants.
      const oiChange = (priceChangePct ?? 0) * (0.3 + rng() * 1.4) + gaussian(rng) * 2.2;
      const prevOi = baseOi;
      const oi = Math.max(lot, Math.round(prevOi * (1 + oiChange / 100)));
      const basisPct = (gaussian(rng) * 0.15 + 0.05); // usually slight premium
      const futPrice = spotPrice ? spotPrice * (1 + basisPct / 100) : 0;
      return {
        oi,
        prevOi,
        priceChangePct: priceChangePct ?? 0,
        futPrice,
        spotPrice: spotPrice ?? 0
      };
    },

    async getPreOpenQuotes(symbols) {
      return symbols.map((symbol) => {
        const series = seriesFor(symbol, 260);
        const prevClose = series[series.length - 1].close;
        const rng = mulberry32(hashString(symbol + 'preopen') ^ daySeed());
        // Most names gap modestly; a few gap hard.
        const gap = gaussian(rng) * 0.8 + (rng() < 0.08 ? gaussian(rng) * 2.5 : 0);
        const preOpenPrice = round(prevClose * (1 + gap / 100));
        const meta = getBySymbol(symbol);
        const preOpenQty = Math.round((meta?.lot ?? 1000) * (10 + rng() * 400));
        return { symbol, preOpenPrice, prevClose, preOpenQty };
      });
    }
  };
}

export default createSampleProvider;
