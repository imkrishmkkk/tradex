// anticipation.js — "what might happen tomorrow" analytics.
// Combines classic floor-trader pivots / CPR, closing strength, range
// compression (NR7 / inside bar), relative strength vs the market, and a
// blended, signed overnight-edge score that ranks gap-up vs gap-down odds.

import { rsi, atrPct, unpack, pctChange, sma } from './indicators.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * Central Pivot Range + standard pivots from the latest completed session.
 * Returns pivot levels and CPR width (a narrow CPR often precedes a trend day).
 */
export function pivots(candle, prevClose) {
  const { high, low, close } = candle;
  const pivot = (high + low + close) / 3;
  const bc = (high + low) / 2;
  const tc = pivot - bc + pivot; // = 2*pivot - bc
  const topCentral = Math.max(tc, bc);
  const botCentral = Math.min(tc, bc);
  const range = high - low;
  return {
    pivot: round(pivot),
    bc: round(botCentral),
    tc: round(topCentral),
    r1: round(2 * pivot - low),
    r2: round(pivot + range),
    r3: round(high + 2 * (pivot - low)),
    s1: round(2 * pivot - high),
    s2: round(pivot - range),
    s3: round(low - 2 * (high - pivot)),
    cprWidthPct: close ? round(((topCentral - botCentral) / close) * 100) : 0,
    narrowCpr: close ? (topCentral - botCentral) / close < 0.005 : false
  };
}

/**
 * Closing strength — where the session closed within its range (0–100).
 * 100 = closed on the high (bullish), 0 = closed on the low (bearish).
 */
export function closingStrength(candle) {
  const { high, low, close } = candle;
  if (high === low) return 50;
  return round(((close - low) / (high - low)) * 100, 1);
}

/**
 * Range-compression flags from the last `n` (default 7) sessions.
 * NR7  — today's range is the narrowest of the last 7.
 * Inside bar — today's high/low sits inside yesterday's.
 */
export function rangeCompression(candles, n = 7) {
  if (candles.length < n + 1) return { nr7: false, insideBar: false, rangeRank: null };
  const ranges = candles.slice(-n).map((c) => c.high - c.low);
  const todayRange = ranges[ranges.length - 1];
  const nr7 = todayRange === Math.min(...ranges);
  const today = candles[candles.length - 1];
  const prev = candles[candles.length - 2];
  const insideBar = today.high <= prev.high && today.low >= prev.low;
  const sorted = [...ranges].sort((a, b) => a - b);
  const rangeRank = sorted.indexOf(todayRange) + 1; // 1 = narrowest
  return { nr7, insideBar, rangeRank };
}

/**
 * Relative-strength rating (1–99) vs a market benchmark series.
 * Compares the stock's blended multi-period return against the benchmark's.
 */
export function relativeStrength(closes, benchmarkCloses) {
  if (closes.length < 30 || benchmarkCloses.length < 30) return 50;
  const periods = [5, 21, 63, 126];
  const ret = (arr, p) => {
    if (arr.length <= p) return 0;
    return pctChange(arr[arr.length - 1 - p], arr[arr.length - 1]);
  };
  // Weighted blend favouring more recent performance.
  const weights = [0.4, 0.3, 0.2, 0.1];
  let stockScore = 0;
  let benchScore = 0;
  periods.forEach((p, i) => {
    stockScore += ret(closes, p) * weights[i];
    benchScore += ret(benchmarkCloses, p) * weights[i];
  });
  const diff = stockScore - benchScore; // outperformance in %
  // Map outperformance to a 1–99 rating via a soft logistic curve.
  const rating = 50 + 49 * Math.tanh(diff / 12);
  return clamp(Math.round(rating), 1, 99);
}

/**
 * Signed overnight-edge score in [-100, +100].
 * Positive favours a gap-up / follow-through long; negative favours gap-down.
 * Blends closing strength, RS, momentum (RSI), trend posture, CPR/pivot
 * positioning and range compression (a coiled spring amplifies the bias).
 */
export function overnightEdge(candles, benchmarkCloses) {
  const { closes } = unpack(candles);
  if (closes.length < 30) {
    return { score: 0, bias: 'neutral', label: 'Neutral', factors: [] };
  }
  const last = candles[candles.length - 1];
  const prev = candles[candles.length - 2];
  const cs = closingStrength(last);
  const rsRating = relativeStrength(closes, benchmarkCloses);
  const r = rsi(closes, 14) ?? 50;
  const piv = pivots(last, prev.close);
  const comp = rangeCompression(candles, 7);
  const sma20 = sma(closes, 20);
  const sma50 = sma(closes, 50);

  const factors = [];
  let score = 0;

  // Closing strength: -1..+1 around the midpoint, weight 30.
  const csComp = ((cs - 50) / 50) * 30;
  score += csComp;
  factors.push({ name: 'Close location', value: `${cs}%`, contribution: round(csComp, 1) });

  // Relative strength vs market, weight 25.
  const rsComp = ((rsRating - 50) / 50) * 25;
  score += rsComp;
  factors.push({ name: 'Relative strength', value: rsRating, contribution: round(rsComp, 1) });

  // RSI momentum, weight 20 (centered at 50, saturates past 30/70).
  const rsiComp = clamp((r - 50) / 20, -1, 1) * 20;
  score += rsiComp;
  factors.push({ name: 'RSI(14)', value: round(r, 0), contribution: round(rsiComp, 1) });

  // Trend posture vs MAs, weight 15.
  let trendComp = 0;
  if (sma20 && sma50) {
    if (last.close > sma20 && sma20 > sma50) trendComp = 15;
    else if (last.close < sma20 && sma20 < sma50) trendComp = -15;
    else trendComp = last.close > sma50 ? 6 : -6;
  }
  score += trendComp;
  factors.push({ name: 'Trend posture', value: trendComp >= 0 ? 'up' : 'down', contribution: trendComp });

  // Position vs CPR/pivot, weight 10.
  let pivComp = 0;
  if (last.close > piv.tc) pivComp = 10;
  else if (last.close < piv.bc) pivComp = -10;
  else pivComp = 0;
  score += pivComp;
  factors.push({ name: 'vs CPR', value: pivComp > 0 ? 'above' : pivComp < 0 ? 'below' : 'inside', contribution: pivComp });

  // Range compression amplifies the existing directional bias by up to 1.25x.
  if (comp.nr7 || comp.insideBar) {
    const amp = comp.nr7 && comp.insideBar ? 0.25 : 0.12;
    const boost = score * amp;
    score += boost;
    factors.push({
      name: comp.nr7 && comp.insideBar ? 'NR7 + inside bar' : comp.nr7 ? 'NR7' : 'Inside bar',
      value: 'coiled',
      contribution: round(boost, 1)
    });
  }

  score = clamp(round(score, 1), -100, 100);
  let bias = 'neutral';
  let label = 'Neutral';
  if (score >= 35) { bias = 'bullish'; label = 'Strong gap-up edge'; }
  else if (score >= 15) { bias = 'bullish'; label = 'Mild gap-up lean'; }
  else if (score <= -35) { bias = 'bearish'; label = 'Strong gap-down edge'; }
  else if (score <= -15) { bias = 'bearish'; label = 'Mild gap-down lean'; }

  return {
    score,
    bias,
    label,
    closingStrength: cs,
    rsRating,
    pivots: piv,
    compression: comp,
    factors
  };
}

function round(v, d = 2) {
  const f = 10 ** d;
  return Math.round(v * f) / f;
}

export default overnightEdge;
