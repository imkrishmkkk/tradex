// indicators.js — pure-JS technical indicators.
// All functions take plain arrays of numbers (or OHLC candle arrays) and are
// dependency-free so they run identically on sample or live data.

/** Simple Moving Average over the last `period` values. */
export function sma(values, period) {
  if (!Array.isArray(values) || values.length < period || period <= 0) return null;
  let sum = 0;
  for (let i = values.length - period; i < values.length; i++) sum += values[i];
  return sum / period;
}

/** Full SMA series (null until enough data). */
export function smaSeries(values, period) {
  const out = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

/** Exponential Moving Average (returns the final value). */
export function ema(values, period) {
  const series = emaSeries(values, period);
  return series.length ? series[series.length - 1] : null;
}

/** Full EMA series. Seeds with the SMA of the first `period` values. */
export function emaSeries(values, period) {
  const out = new Array(values.length).fill(null);
  if (values.length < period || period <= 0) return out;
  const k = 2 / (period + 1);
  let prev = sma(values.slice(0, period), period);
  out[period - 1] = prev;
  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

/** Wilder's RSI over `period` (default 14). Returns 0–100 or null. */
export function rsi(closes, period = 14) {
  if (closes.length < period + 1) return null;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gain += diff;
    else loss -= diff;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const up = diff > 0 ? diff : 0;
    const down = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + up) / period;
    avgLoss = (avgLoss * (period - 1) + down) / period;
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

/**
 * Average True Range (Wilder). `candles` = [{high, low, close}, ...].
 * Returns the final ATR value over `period` (default 14).
 */
export function atr(candles, period = 14) {
  if (candles.length < period + 1) return null;
  const trs = [];
  for (let i = 1; i < candles.length; i++) {
    const h = candles[i].high;
    const l = candles[i].low;
    const pc = candles[i - 1].close;
    trs.push(Math.max(h - l, Math.abs(h - pc), Math.abs(l - pc)));
  }
  let prev = sma(trs.slice(0, period), period);
  for (let i = period; i < trs.length; i++) {
    prev = (prev * (period - 1) + trs[i]) / period;
  }
  return prev;
}

/** ATR as a percentage of the latest close (volatility %). */
export function atrPct(candles, period = 14) {
  const a = atr(candles, period);
  if (a == null) return null;
  const close = candles[candles.length - 1].close;
  return close ? (a / close) * 100 : null;
}

/**
 * Volume ratio: latest volume vs the average of the prior `period` volumes.
 * > 1 means above-average participation.
 */
export function volumeRatio(volumes, period = 20) {
  if (volumes.length < period + 1) return null;
  const recent = volumes.slice(-(period + 1), -1);
  const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
  if (!avg) return null;
  return volumes[volumes.length - 1] / avg;
}

/**
 * Distance from the 52-week (≈252 session) high and low, as percentages.
 * Returns { high, low, fromHighPct, fromLowPct }.
 */
export function fiftyTwoWeek(closes, lookback = 252) {
  if (!closes.length) return null;
  const window = closes.slice(-lookback);
  const high = Math.max(...window);
  const low = Math.min(...window);
  const last = closes[closes.length - 1];
  return {
    high,
    low,
    fromHighPct: high ? ((last - high) / high) * 100 : 0,
    fromLowPct: low ? ((last - low) / low) * 100 : 0
  };
}

/** Percentage change between two values. */
export function pctChange(from, to) {
  if (!from) return 0;
  return ((to - from) / from) * 100;
}

/** Rolling highest high / lowest low over the last `n` candles (excludes current if exclude=true). */
export function rollingExtreme(values, n, exclude = false) {
  const slice = exclude ? values.slice(-(n + 1), -1) : values.slice(-n);
  if (!slice.length) return { high: null, low: null };
  return { high: Math.max(...slice), low: Math.min(...slice) };
}

/** Convenience: extract close/high/low/volume arrays from candle objects. */
export function unpack(candles) {
  return {
    closes: candles.map((c) => c.close),
    highs: candles.map((c) => c.high),
    lows: candles.map((c) => c.low),
    opens: candles.map((c) => c.open),
    volumes: candles.map((c) => c.volume)
  };
}
