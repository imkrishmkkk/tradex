// premarket.js — NSE pre-open session (09:00–09:08) gap scanner.
// Turns pre-open quotes into a ranked list of gappers with simple
// gap-fill / continuation context.

const round = (v, d = 2) => {
  const f = 10 ** d;
  return Math.round(v * f) / f;
};

/**
 * Build a pre-market mover record from a pre-open quote.
 * @param q { symbol, preOpenPrice, prevClose, preOpenQty }
 */
export function premarketMover(q) {
  const gapPct = q.prevClose ? ((q.preOpenPrice - q.prevClose) / q.prevClose) * 100 : 0;
  const direction = gapPct >= 0 ? 'up' : 'down';
  let magnitude = 'flat';
  const ag = Math.abs(gapPct);
  if (ag >= 3) magnitude = 'large';
  else if (ag >= 1.5) magnitude = 'moderate';
  else if (ag >= 0.5) magnitude = 'small';
  return {
    symbol: q.symbol,
    preOpenPrice: round(q.preOpenPrice),
    prevClose: round(q.prevClose),
    gapPct: round(gapPct),
    indicativeQty: q.preOpenQty ?? null,
    direction,
    magnitude
  };
}

/**
 * Scan a batch of pre-open quotes.
 * Returns top gap-ups and gap-downs plus a participation summary.
 */
export function scanPremarket(quotes, { minGap = 0.5, limit = 10 } = {}) {
  const movers = quotes
    .map(premarketMover)
    .filter((m) => Math.abs(m.gapPct) >= minGap);

  const gapUps = movers
    .filter((m) => m.direction === 'up')
    .sort((a, b) => b.gapPct - a.gapPct)
    .slice(0, limit);
  const gapDowns = movers
    .filter((m) => m.direction === 'down')
    .sort((a, b) => a.gapPct - b.gapPct)
    .slice(0, limit);

  const advancing = movers.filter((m) => m.direction === 'up').length;
  const declining = movers.filter((m) => m.direction === 'down').length;

  return {
    available: quotes.length > 0,
    gapUps,
    gapDowns,
    summary: {
      scanned: quotes.length,
      gapping: movers.length,
      advancing,
      declining,
      tone: advancing > declining ? 'positive' : advancing < declining ? 'negative' : 'mixed'
    }
  };
}

export default scanPremarket;
