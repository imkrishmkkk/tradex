// engine.js — the heart of Tradex.
// Pulls daily candles + derivatives for the whole F&O universe from whichever
// provider is active, runs every analytic, and assembles a single scan result:
// breadth, sector rotation, gainers/losers, tradeable candidates, tomorrow's
// gap watch, OI buildup, optional pre-market movers, and plain-English takeaways.

import { UNIVERSE, SECTORS } from '../data/universe.js';
import { runAllSetups } from './setups.js';
import { overnightEdge } from './anticipation.js';
import { derivativeSnapshot, rankBuildups } from './derivatives.js';
import { scanPremarket } from './premarket.js';
import { unpack, pctChange, rsi, fiftyTwoWeek, sma } from './indicators.js';

const round = (v, d = 2) => {
  const f = 10 ** d;
  return Math.round(v * f) / f;
};

/**
 * Run a full market scan.
 * @param provider  active data provider (sample | upstox)
 * @param opts { premarket?: boolean, onProgress?: (p)=>void }
 */
export async function runScan(provider, opts = {}) {
  const startedAt = new Date();
  const { premarket = false, onProgress } = opts;
  const symbols = UNIVERSE.map((s) => s.symbol);
  const total = symbols.length;

  // Benchmark (NIFTY 50) drives relative-strength + breadth comparison.
  const benchmark = await provider.getBenchmarkCandles().catch(() => []);
  const benchmarkCloses = benchmark.map((c) => c.close);
  const benchmarkChange = benchmarkCloses.length >= 2
    ? pctChange(benchmarkCloses[benchmarkCloses.length - 2], benchmarkCloses[benchmarkCloses.length - 1])
    : 0;

  const rows = [];
  let done = 0;
  for (const meta of UNIVERSE) {
    let candles;
    try {
      candles = await provider.getDailyCandles(meta.symbol, { count: 260 });
    } catch (e) {
      done++;
      continue;
    }
    if (!candles || candles.length < 30) { done++; continue; }

    const { closes } = unpack(candles);
    const last = candles[candles.length - 1];
    const prev = candles[candles.length - 2];
    const changePct = pctChange(prev.close, last.close);
    const setups = runAllSetups(candles);
    const best = setups[0];
    const edge = overnightEdge(candles, benchmarkCloses);
    const ftw = fiftyTwoWeek(closes);

    let deriv = null;
    try {
      const draw = await provider.getDerivatives(meta.symbol, { spotPrice: last.close, priceChangePct: changePct });
      if (draw) deriv = derivativeSnapshot(meta.symbol, draw);
    } catch (e) { /* derivatives optional */ }

    rows.push({
      symbol: meta.symbol,
      name: meta.name,
      sector: meta.sector,
      indices: meta.indices,
      ltp: round(last.close),
      changePct: round(changePct),
      volume: last.volume,
      rsi: round(rsi(closes, 14) ?? 50, 0),
      fromHighPct: round(ftw?.fromHighPct ?? 0),
      fromLowPct: round(ftw?.fromLowPct ?? 0),
      setups,
      bestSetup: best,
      edge,
      deriv
    });

    done++;
    if (onProgress && done % 10 === 0) onProgress({ done, total });
  }
  if (onProgress) onProgress({ done: total, total });

  return assemble(rows, { benchmarkChange, startedAt, provider, premarket });
}

/** Turn per-stock rows into the dashboard payload. */
async function assemble(rows, ctx) {
  const { benchmarkChange, startedAt, provider } = ctx;

  // ── Breadth ──────────────────────────────────────────────────────
  const advancers = rows.filter((r) => r.changePct > 0).length;
  const decliners = rows.filter((r) => r.changePct < 0).length;
  const unchanged = rows.length - advancers - decliners;
  const advDeclRatio = decliners ? round(advancers / decliners, 2) : advancers;
  const aboveRsi60 = rows.filter((r) => r.rsi >= 60).length;
  const nearHigh = rows.filter((r) => r.fromHighPct > -3).length;
  const breadthScore = rows.length ? round((advancers / rows.length) * 100, 0) : 50;
  let breadthTone = 'neutral';
  if (breadthScore >= 60) breadthTone = 'bullish';
  else if (breadthScore <= 40) breadthTone = 'bearish';

  // ── Gainers / Losers ─────────────────────────────────────────────
  const byChange = [...rows].sort((a, b) => b.changePct - a.changePct);
  const gainers = byChange.slice(0, 10).map(slimMover);
  const losers = byChange.slice(-10).reverse().map(slimMover);

  // ── Sector rotation ──────────────────────────────────────────────
  const sectors = SECTORS.map((sector) => {
    const members = rows.filter((r) => r.sector === sector);
    if (!members.length) return null;
    const avgChange = round(members.reduce((a, r) => a + r.changePct, 0) / members.length, 2);
    const adv = members.filter((r) => r.changePct > 0).length;
    const avgRs = round(members.reduce((a, r) => a + (r.edge?.rsRating ?? 50), 0) / members.length, 0);
    return {
      sector,
      count: members.length,
      avgChange,
      advancers: adv,
      decliners: members.length - adv,
      avgRs,
      breadthPct: round((adv / members.length) * 100, 0)
    };
  }).filter(Boolean).sort((a, b) => b.avgChange - a.avgChange);

  // ── Tradeable candidates (top setups, strong edge) ───────────────
  const candidates = rows
    .filter((r) => r.bestSetup && r.bestSetup.detected && r.bestSetup.score >= 60)
    .map((r) => ({
      symbol: r.symbol,
      name: r.name,
      sector: r.sector,
      ltp: r.ltp,
      changePct: r.changePct,
      rsi: r.rsi,
      setup: r.bestSetup.name,
      score: r.bestSetup.score,
      reason: r.bestSetup.reason,
      edgeScore: r.edge?.score ?? 0,
      edgeBias: r.edge?.bias ?? 'neutral',
      fromHighPct: r.fromHighPct,
      rsRating: r.edge?.rsRating ?? 50,
      trigger: r.bestSetup.meta?.breakoutTrigger ?? r.bestSetup.meta?.prevHigh ?? null
    }))
    .sort((a, b) => b.score - a.score || b.edgeScore - a.edgeScore)
    .slice(0, 20);

  // ── Cup & Handle watch (specific pattern panel) ──────────────────
  const cupAndHandle = rows
    .map((r) => ({ r, ch: r.setups.find((s) => s.name === 'Cup & Handle') }))
    .filter((x) => x.ch && x.ch.detected)
    .map((x) => ({
      symbol: x.r.symbol,
      name: x.r.name,
      ltp: x.r.ltp,
      score: x.ch.score,
      rim: x.ch.meta?.rim ?? null,
      trigger: x.ch.meta?.breakoutTrigger ?? null,
      reason: x.ch.reason
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  // ── Tomorrow's gap watch (signed overnight edge) ─────────────────
  const ranked = [...rows].sort((a, b) => (b.edge?.score ?? 0) - (a.edge?.score ?? 0));
  const gapUp = ranked
    .filter((r) => (r.edge?.score ?? 0) >= 15)
    .slice(0, 10)
    .map(slimEdge);
  const gapDown = ranked
    .filter((r) => (r.edge?.score ?? 0) <= -15)
    .reverse()
    .slice(0, 10)
    .map(slimEdge);

  // ── OI buildup ───────────────────────────────────────────────────
  const snaps = rows.filter((r) => r.deriv).map((r) => r.deriv);
  const buildups = rankBuildups(snaps, 8);

  // ── Pre-market movers (optional) ─────────────────────────────────
  let premarket = { available: false, gapUps: [], gapDowns: [], summary: null };
  if (ctx.premarket && typeof provider.getPreOpenQuotes === 'function') {
    try {
      const quotes = await provider.getPreOpenQuotes(rows.map((r) => r.symbol));
      premarket = scanPremarket(quotes, { minGap: 0.5, limit: 10 });
    } catch (e) { /* pre-open optional */ }
  }

  // ── Takeaways (plain-English summary) ────────────────────────────
  const takeaways = buildTakeaways({
    breadthScore, breadthTone, advancers, decliners, benchmarkChange,
    sectors, candidates, gapUp, gapDown, buildups, nearHigh, aboveRsi60
  });

  const finishedAt = new Date();
  return {
    meta: {
      provider: provider.getName(),
      generatedAt: finishedAt.toISOString(),
      durationMs: finishedAt - startedAt,
      universeSize: rows.length,
      benchmarkChange: round(benchmarkChange, 2)
    },
    breadth: {
      advancers, decliners, unchanged, advDeclRatio,
      breadthScore, breadthTone, aboveRsi60, nearHigh
    },
    indices: buildIndexSummary(rows, benchmarkChange),
    gainers,
    losers,
    sectors,
    candidates,
    cupAndHandle,
    tomorrow: { gapUp, gapDown },
    oiBuildup: {
      longs: buildups.longs,
      shorts: buildups.shorts,
      covering: buildups.covering,
      unwinding: buildups.unwinding
    },
    premarket,
    takeaways
  };
}

function slimMover(r) {
  return { symbol: r.symbol, name: r.name, sector: r.sector, ltp: r.ltp, changePct: r.changePct, rsi: r.rsi };
}

function slimEdge(r) {
  return {
    symbol: r.symbol,
    name: r.name,
    sector: r.sector,
    ltp: r.ltp,
    changePct: r.changePct,
    edgeScore: r.edge?.score ?? 0,
    bias: r.edge?.bias ?? 'neutral',
    label: r.edge?.label ?? 'Neutral',
    closingStrength: r.edge?.closingStrength ?? 50,
    rsRating: r.edge?.rsRating ?? 50,
    nr7: r.edge?.compression?.nr7 ?? false,
    insideBar: r.edge?.compression?.insideBar ?? false,
    pivot: r.edge?.pivots?.pivot ?? null,
    r1: r.edge?.pivots?.r1 ?? null,
    s1: r.edge?.pivots?.s1 ?? null,
    topFactors: (r.edge?.factors ?? [])
      .slice()
      .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
      .slice(0, 3)
  };
}

/** Synthesize index-level summaries from constituent rows. */
function buildIndexSummary(rows, benchmarkChange) {
  const tags = [
    { key: 'NIFTY50', label: 'NIFTY 50' },
    { key: 'BANKNIFTY', label: 'BANK NIFTY' },
    { key: 'FINNIFTY', label: 'FIN NIFTY' },
    { key: 'NEXT50', label: 'NIFTY NEXT 50' }
  ];
  return tags.map(({ key, label }) => {
    const members = rows.filter((r) => r.indices.includes(key));
    if (!members.length) return { key, label, changePct: 0, advancers: 0, decliners: 0 };
    const avg = round(members.reduce((a, r) => a + r.changePct, 0) / members.length, 2);
    const adv = members.filter((r) => r.changePct > 0).length;
    return {
      key,
      label,
      changePct: avg,
      advancers: adv,
      decliners: members.length - adv,
      members: members.length
    };
  });
}

function buildTakeaways(ctx) {
  const t = [];
  const {
    breadthScore, breadthTone, advancers, decliners, sectors,
    candidates, gapUp, gapDown, buildups, nearHigh, aboveRsi60
  } = ctx;

  t.push(
    breadthTone === 'bullish'
      ? `Broad-based strength: ${advancers} advancers vs ${decliners} decliners (breadth ${breadthScore}%).`
      : breadthTone === 'bearish'
      ? `Weak breadth: only ${advancers} of ${advancers + decliners} F&O names higher (breadth ${breadthScore}%).`
      : `Mixed tape: ${advancers} up / ${decliners} down — no decisive breadth.`
  );

  if (sectors.length) {
    const top = sectors[0];
    const bottom = sectors[sectors.length - 1];
    t.push(`Money rotating into ${top.sector} (${top.avgChange >= 0 ? '+' : ''}${top.avgChange}%) and out of ${bottom.sector} (${bottom.avgChange}%).`);
  }

  if (candidates.length) {
    const names = candidates.slice(0, 3).map((c) => `${c.symbol} (${c.setup} ${c.score})`).join(', ');
    t.push(`${candidates.length} tradeable setups flagged — top: ${names}.`);
  } else {
    t.push('No high-conviction setups cleared the 60+ score filter today.');
  }

  if (gapUp.length || gapDown.length) {
    t.push(`Tomorrow's lean: ${gapUp.length} names carry a gap-up edge, ${gapDown.length} a gap-down edge.`);
  }

  if (buildups.longs.length || buildups.shorts.length) {
    const lb = buildups.longs[0];
    const sb = buildups.shorts[0];
    const parts = [];
    if (lb) parts.push(`long buildup leader ${lb.symbol} (+${lb.oiChangePct}% OI)`);
    if (sb) parts.push(`short buildup in ${sb.symbol} (+${sb.oiChangePct}% OI)`);
    if (parts.length) t.push(`Derivatives: ${parts.join(', ')}.`);
  }

  t.push(`${nearHigh} names within 3% of their 52-week high; ${aboveRsi60} showing RSI ≥ 60.`);
  return t;
}

export default runScan;
