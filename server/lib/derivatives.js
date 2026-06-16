// derivatives.js — futures / open-interest analytics.
// Classifies the classic price-vs-OI buildup quadrants, computes OI change %,
// and the futures basis (premium/discount) vs spot.

/**
 * Price × OI buildup classification.
 *   Price ↑ + OI ↑  → Long buildup
 *   Price ↓ + OI ↑  → Short buildup
 *   Price ↑ + OI ↓  → Short covering
 *   Price ↓ + OI ↓  → Long unwinding
 *
 * @param priceChangePct  futures (or spot) % change on the day
 * @param oiChangePct      open-interest % change on the day
 */
export function classifyBuildup(priceChangePct, oiChangePct) {
  const pUp = priceChangePct >= 0;
  const oiUp = oiChangePct >= 0;
  let type;
  let bias;
  if (pUp && oiUp) { type = 'Long Buildup'; bias = 'bullish'; }
  else if (!pUp && oiUp) { type = 'Short Buildup'; bias = 'bearish'; }
  else if (pUp && !oiUp) { type = 'Short Covering'; bias = 'bullish'; }
  else { type = 'Long Unwinding'; bias = 'bearish'; }

  // Strength scales with the combined magnitude of both moves (0–100).
  const strength = Math.min(
    100,
    Math.round((Math.abs(priceChangePct) * 6 + Math.abs(oiChangePct) * 2.5))
  );
  return { type, bias, strength };
}

/** OI change percentage between two readings. */
export function oiChangePct(prevOi, oi) {
  if (!prevOi) return 0;
  return ((oi - prevOi) / prevOi) * 100;
}

/**
 * Futures basis vs spot.
 * Positive = premium (contango / bullish carry), negative = discount (backwardation).
 */
export function futuresBasis(futPrice, spotPrice) {
  if (!spotPrice) return { abs: 0, pct: 0, state: 'flat' };
  const abs = futPrice - spotPrice;
  const pct = (abs / spotPrice) * 100;
  let state = 'flat';
  if (pct > 0.05) state = 'premium';
  else if (pct < -0.05) state = 'discount';
  return { abs: round(abs), pct: round(pct, 3), state };
}

/**
 * Build a full derivatives snapshot for one symbol.
 * @param d { priceChangePct, oi, prevOi, futPrice, spotPrice }
 */
export function derivativeSnapshot(symbol, d) {
  const oiChg = oiChangePct(d.prevOi, d.oi);
  const buildup = classifyBuildup(d.priceChangePct, oiChg);
  const basis = futuresBasis(d.futPrice, d.spotPrice);
  return {
    symbol,
    oi: d.oi,
    oiChangePct: round(oiChg, 2),
    priceChangePct: round(d.priceChangePct, 2),
    futPrice: round(d.futPrice),
    spotPrice: round(d.spotPrice),
    basis,
    buildup
  };
}

/** Rank derivative snapshots and split into bullish / bearish buildups. */
export function rankBuildups(snapshots, limit = 8) {
  const score = (s) => s.buildup.strength * (s.buildup.bias === 'bullish' ? 1 : -1);
  const sorted = [...snapshots].sort((a, b) => Math.abs(b.buildup.strength) - Math.abs(a.buildup.strength));
  const longs = sorted
    .filter((s) => s.buildup.type === 'Long Buildup')
    .slice(0, limit);
  const shorts = sorted
    .filter((s) => s.buildup.type === 'Short Buildup')
    .slice(0, limit);
  const covering = sorted.filter((s) => s.buildup.type === 'Short Covering').slice(0, limit);
  const unwinding = sorted.filter((s) => s.buildup.type === 'Long Unwinding').slice(0, limit);
  return { longs, shorts, covering, unwinding, _score: score };
}

function round(v, d = 2) {
  const f = 10 ** d;
  return Math.round(v * f) / f;
}

export default derivativeSnapshot;
