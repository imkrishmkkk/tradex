// providers/index.js — provider factory + common interface contract.
//
// Every provider implements:
//   getName(): string
//   isReady(): boolean | Promise<boolean>
//   requiresAuth(): boolean
//   getDailyCandles(symbol, { count }): Promise<Candle[]>
//   getBenchmarkCandles({ count }): Promise<Candle[]>
//   getDerivatives(symbol, { spotPrice, priceChangePct }): Promise<Deriv|null>
//   getPreOpenQuotes(symbols): Promise<PreOpenQuote[]>
//
// Candle = { date, open, high, low, close, volume }

import { createSampleProvider } from './sample.js';
import { createUpstoxProvider } from './upstox.js';
import { getToken } from '../models/Token.js';

const sample = createSampleProvider();
const upstox = createUpstoxProvider({ getToken: () => getToken('upstox') });

/**
 * Resolve a provider by name. Falls back to sample for anything unknown.
 * @param {'sample'|'upstox'} name
 */
export function getProvider(name) {
  const wanted = (name || process.env.DATA_PROVIDER || 'sample').toLowerCase();
  if (wanted === 'upstox') return upstox;
  return sample;
}

export function listProviders() {
  return [
    { name: 'sample', label: 'Demo data', requiresAuth: false },
    { name: 'upstox', label: 'Upstox (live)', requiresAuth: true }
  ];
}

export { sample, upstox };
export default getProvider;
