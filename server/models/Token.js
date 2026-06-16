// models/Token.js — stores the daily Upstox OAuth access token.
// Upstox tokens expire each trading day, so we keep a single "current" token
// per provider. Uses MongoDB when connected, otherwise an in-memory holder.

import mongoose from 'mongoose';
import { isMongo } from './db.js';

const TokenSchema = new mongoose.Schema(
  {
    provider: { type: String, unique: true, index: true },
    accessToken: String,
    issuedAt: Date,
    expiresAt: Date,
    extra: { type: mongoose.Schema.Types.Mixed }
  },
  { timestamps: true }
);

const TokenModel = mongoose.models.Token || mongoose.model('Token', TokenSchema);

let memToken = null; // { provider, accessToken, issuedAt, expiresAt }

// Upstox access tokens expire at ~03:30 IST the next day. We compute the next
// expiry boundary so a stored token is auto-invalidated past its trading day.
function nextExpiry() {
  const now = new Date();
  const exp = new Date(now);
  exp.setUTCHours(22, 0, 0, 0); // ~03:30 IST ≈ 22:00 UTC prior day boundary buffer
  if (exp <= now) exp.setUTCDate(exp.getUTCDate() + 1);
  return exp;
}

export async function saveToken(provider, accessToken, extra = {}) {
  const record = {
    provider,
    accessToken,
    issuedAt: new Date(),
    expiresAt: nextExpiry(),
    extra
  };
  if (isMongo()) {
    await TokenModel.findOneAndUpdate({ provider }, record, { upsert: true, new: true });
    return record;
  }
  memToken = record;
  return record;
}

export async function getToken(provider = 'upstox') {
  let rec;
  if (isMongo()) {
    rec = await TokenModel.findOne({ provider }).lean();
  } else {
    rec = memToken && memToken.provider === provider ? memToken : null;
  }
  if (!rec) return null;
  if (rec.expiresAt && new Date(rec.expiresAt) <= new Date()) return null; // expired today
  return rec.accessToken;
}

export async function tokenStatus(provider = 'upstox') {
  let rec;
  if (isMongo()) rec = await TokenModel.findOne({ provider }).lean();
  else rec = memToken && memToken.provider === provider ? memToken : null;
  if (!rec) return { connected: false };
  const valid = !rec.expiresAt || new Date(rec.expiresAt) > new Date();
  return {
    connected: valid,
    issuedAt: rec.issuedAt,
    expiresAt: rec.expiresAt
  };
}

export async function clearToken(provider = 'upstox') {
  if (isMongo()) await TokenModel.deleteOne({ provider });
  else memToken = null;
}

export default TokenModel;
