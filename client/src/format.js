// format.js — display helpers shared across dashboard panels.

export const fmtPct = (v, withSign = true) => {
  if (v == null || Number.isNaN(v)) return '–';
  const s = withSign && v > 0 ? '+' : '';
  return `${s}${Number(v).toFixed(2)}%`;
};

export const fmtNum = (v) => {
  if (v == null) return '–';
  return Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 });
};

export const fmtPrice = (v) => {
  if (v == null) return '–';
  return `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// Compact Indian-style large number (e.g. 1.2 Cr, 45 L).
export const fmtCompact = (v) => {
  if (v == null) return '–';
  const n = Number(v);
  if (n >= 1e7) return `${(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `${(n / 1e5).toFixed(2)} L`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(n);
};

export const changeClass = (v) => (v > 0 ? 'up' : v < 0 ? 'down' : 'flat');

export const biasClass = (bias) =>
  bias === 'bullish' ? 'bull' : bias === 'bearish' ? 'bear' : 'neutral';

export const buildupColor = (type) => {
  switch (type) {
    case 'Long Buildup': return 'bull';
    case 'Short Covering': return 'bull';
    case 'Short Buildup': return 'bear';
    case 'Long Unwinding': return 'bear';
    default: return 'neutral';
  }
};

export const timeAgo = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
};
