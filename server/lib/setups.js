// setups.js — chart-pattern / trade-setup detectors.
// Each detector returns { name, detected, score (0–100), reason, meta }.
// Scores are heuristic and tuned to be comparable across detectors.

import {
  sma,
  ema,
  rsi,
  atrPct,
  volumeRatio,
  fiftyTwoWeek,
  unpack,
  rollingExtreme,
  pctChange
} from './indicators.js';

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));

/**
 * VCP — Volatility Contraction Pattern.
 * Looks for a stair-step of shrinking pullbacks, falling volume into the base,
 * price near 52w high and above key moving averages.
 */
export function detectVCP(candles) {
  const { closes, highs, lows, volumes } = unpack(candles);
  if (closes.length < 60) return notDetected('VCP');

  const last = closes[closes.length - 1];
  const sma50 = sma(closes, 50);
  const sma200 = closes.length >= 200 ? sma(closes, 200) : sma(closes, Math.min(150, closes.length));
  const ftw = fiftyTwoWeek(closes);

  // Measure three successive swing contractions over the trailing window.
  const segLen = 12;
  const contractions = [];
  for (let s = 0; s < 3; s++) {
    const end = closes.length - s * segLen;
    const start = end - segLen;
    if (start < 0) break;
    const segH = Math.max(...highs.slice(start, end));
    const segL = Math.min(...lows.slice(start, end));
    contractions.push(((segH - segL) / segH) * 100);
  }
  // contractions[0] is most recent. We want recent < older (tightening).
  const tightening =
    contractions.length === 3 &&
    contractions[0] < contractions[1] &&
    contractions[1] < contractions[2];

  const volTrendDown =
    sma(volumes.slice(-10), 10) < sma(volumes.slice(-30), 10) * 1.05;
  const aboveMAs = sma50 && last > sma50 && (!sma200 || last > sma200);
  const nearHigh = ftw && ftw.fromHighPct > -12;
  const tightBase = contractions[0] != null && contractions[0] < 10;

  let score = 0;
  if (tightening) score += 35;
  if (tightBase) score += 20;
  if (volTrendDown) score += 15;
  if (aboveMAs) score += 20;
  if (nearHigh) score += 10;

  const detected = score >= 55 && aboveMAs;
  const reason = detected
    ? `Tightening base (${contractions.map((c) => c.toFixed(1)).join('→')}%) on fading volume, ${ftw.fromHighPct.toFixed(1)}% from 52w high`
    : 'No clean volatility contraction';
  return {
    name: 'VCP',
    detected,
    score: clamp(Math.round(score)),
    reason,
    meta: { contractions, fromHighPct: ftw?.fromHighPct }
  };
}

/**
 * Cup & Handle — rounded base (cup) followed by a shallow drift (handle)
 * near the rim, poised to break out.
 */
export function detectCupAndHandle(candles) {
  const { closes, highs, lows } = unpack(candles);
  if (closes.length < 50) return notDetected('Cup & Handle');

  const cup = closes.slice(-40, -8);
  const handle = closes.slice(-8);
  if (cup.length < 20) return notDetected('Cup & Handle');

  const leftRim = cup[0];
  const rightRim = cup[cup.length - 1];
  const cupLow = Math.min(...cup);
  const cupDepth = ((Math.max(leftRim, rightRim) - cupLow) / Math.max(leftRim, rightRim)) * 100;
  const rimSymmetry = Math.abs(pctChange(leftRim, rightRim)); // both rims similar height
  const handleHigh = Math.max(...handle);
  const handleLow = Math.min(...handle);
  const handleDepth = ((handleHigh - handleLow) / handleHigh) * 100;
  const last = closes[closes.length - 1];
  const rim = Math.max(leftRim, rightRim);

  // U-shape check: lowest point should sit in the middle third of the cup.
  const lowIdx = cup.indexOf(cupLow);
  const middle = lowIdx > cup.length * 0.25 && lowIdx < cup.length * 0.75;

  let score = 0;
  if (cupDepth >= 12 && cupDepth <= 45) score += 30;
  if (rimSymmetry < 8) score += 20;
  if (middle) score += 15;
  if (handleDepth < cupDepth * 0.5 && handleDepth < 15) score += 20;
  if (last > rim * 0.97) score += 15; // coiling under the rim

  const detected = score >= 60;
  return {
    name: 'Cup & Handle',
    detected,
    score: clamp(Math.round(score)),
    reason: detected
      ? `Cup depth ${cupDepth.toFixed(0)}%, handle ${handleDepth.toFixed(1)}%, price coiling under rim ${rim.toFixed(0)}`
      : 'No cup-and-handle geometry',
    meta: { cupDepth, handleDepth, rim, breakoutTrigger: +(rim * 1.005).toFixed(2) }
  };
}

/**
 * Momentum — trend + strength leadership.
 * Strong RSI, above rising MAs, near 52w high, expanding above average volume.
 */
export function detectMomentum(candles) {
  const { closes, volumes } = unpack(candles);
  if (closes.length < 50) return notDetected('Momentum');

  const last = closes[closes.length - 1];
  const ema21 = ema(closes, 21);
  const sma50 = sma(closes, 50);
  const r = rsi(closes, 14);
  const ftw = fiftyTwoWeek(closes);
  const vr = volumeRatio(volumes, 20) || 1;
  const mom1m = pctChange(closes[closes.length - 21] ?? closes[0], last);

  let score = 0;
  if (r != null && r >= 60) score += 25;
  if (ema21 && sma50 && last > ema21 && ema21 > sma50) score += 25;
  if (ftw && ftw.fromHighPct > -8) score += 20;
  if (mom1m > 6) score += 15;
  if (vr > 1.2) score += 15;

  const detected = score >= 60;
  return {
    name: 'Momentum',
    detected,
    score: clamp(Math.round(score)),
    reason: detected
      ? `RSI ${r?.toFixed(0)}, +${mom1m.toFixed(1)}% / 1m, vol ${vr.toFixed(1)}x, ${ftw.fromHighPct.toFixed(1)}% from high`
      : 'Trend not strong enough',
    meta: { rsi: r, mom1m, volumeRatio: vr }
  };
}

/**
 * Breakout — close pushing through a recent consolidation high with volume.
 */
export function detectBreakout(candles) {
  const { closes, highs, volumes } = unpack(candles);
  if (closes.length < 30) return notDetected('Breakout');

  const last = closes[closes.length - 1];
  const prevHigh = rollingExtreme(highs.slice(0, -1), 20).high; // 20-day high excluding today
  const vr = volumeRatio(volumes, 20) || 1;
  const atrv = atrPct(candles, 14) || 2;
  const overBy = prevHigh ? pctChange(prevHigh, last) : 0;

  let score = 0;
  if (last > prevHigh) score += 40;
  if (overBy > 0.5 && overBy < atrv * 3) score += 20; // decisive but not exhausted
  if (vr > 1.5) score += 25;
  else if (vr > 1.2) score += 12;
  if (rsi(closes, 14) > 55) score += 15;

  const detected = last > prevHigh && score >= 55;
  return {
    name: 'Breakout',
    detected,
    score: clamp(Math.round(score)),
    reason: detected
      ? `Cleared 20d high ${prevHigh.toFixed(0)} (+${overBy.toFixed(1)}%) on ${vr.toFixed(1)}x volume`
      : 'No volume breakout above range',
    meta: { prevHigh, overBy, volumeRatio: vr }
  };
}

/**
 * Pullback — healthy dip to a rising moving average inside an uptrend.
 */
export function detectPullback(candles) {
  const { closes } = unpack(candles);
  if (closes.length < 60) return notDetected('Pullback');

  const last = closes[closes.length - 1];
  const ema21 = ema(closes, 21);
  const sma50 = sma(closes, 50);
  const r = rsi(closes, 14);
  const uptrend = sma50 && ema21 && ema21 > sma50 && last > sma50;
  const distToEma = ema21 ? Math.abs(pctChange(ema21, last)) : 99;
  const dippedFromHigh = pctChange(Math.max(...closes.slice(-15)), last);

  let score = 0;
  if (uptrend) score += 30;
  if (distToEma < 3) score += 25; // hugging the 21 EMA
  if (r != null && r >= 40 && r <= 55) score += 25; // reset but not broken
  if (dippedFromHigh < -2 && dippedFromHigh > -10) score += 20;

  const detected = score >= 60 && uptrend;
  return {
    name: 'Pullback',
    detected,
    score: clamp(Math.round(score)),
    reason: detected
      ? `Uptrend dip to 21EMA (${distToEma.toFixed(1)}% away), RSI ${r?.toFixed(0)} reset`
      : 'No constructive pullback',
    meta: { rsi: r, distToEma }
  };
}

function notDetected(name) {
  return { name, detected: false, score: 0, reason: 'Insufficient data', meta: {} };
}

/** Run every detector and return them sorted by score (best first). */
export function runAllSetups(candles) {
  const all = [
    detectVCP(candles),
    detectCupAndHandle(candles),
    detectMomentum(candles),
    detectBreakout(candles),
    detectPullback(candles)
  ];
  return all.sort((a, b) => b.score - a.score);
}

export default runAllSetups;
