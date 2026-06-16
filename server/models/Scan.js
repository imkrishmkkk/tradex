// models/Scan.js — persisted scan results with an in-memory fallback.
// Exposes a tiny repository API (saveScan / latestScan / listScans / getScan)
// that transparently uses MongoDB when connected, otherwise an array.

import mongoose from 'mongoose';
import { isMongo } from './db.js';

const ScanSchema = new mongoose.Schema(
  {
    provider: { type: String, index: true },
    generatedAt: { type: Date, index: true },
    durationMs: Number,
    universeSize: Number,
    premarket: { type: Boolean, default: false },
    result: { type: mongoose.Schema.Types.Mixed } // full dashboard payload
  },
  { timestamps: true }
);

const ScanModel = mongoose.models.Scan || mongoose.model('Scan', ScanSchema);

// In-memory ring buffer (most-recent-last).
const memory = [];
const MEM_LIMIT = 50;
let memId = 1;

export async function saveScan(doc) {
  const record = {
    provider: doc.meta.provider,
    generatedAt: new Date(doc.meta.generatedAt),
    durationMs: doc.meta.durationMs,
    universeSize: doc.meta.universeSize,
    premarket: !!doc.premarket?.available,
    result: doc
  };
  if (isMongo()) {
    const saved = await ScanModel.create(record);
    return { id: saved._id.toString(), ...record };
  }
  const mem = { id: String(memId++), ...record };
  memory.push(mem);
  if (memory.length > MEM_LIMIT) memory.shift();
  return mem;
}

export async function latestScan() {
  if (isMongo()) {
    const doc = await ScanModel.findOne().sort({ generatedAt: -1 }).lean();
    return doc ? { id: doc._id.toString(), ...doc } : null;
  }
  return memory.length ? memory[memory.length - 1] : null;
}

export async function listScans(limit = 20) {
  if (isMongo()) {
    const docs = await ScanModel.find()
      .sort({ generatedAt: -1 })
      .limit(limit)
      .select('provider generatedAt durationMs universeSize premarket')
      .lean();
    return docs.map((d) => ({ id: d._id.toString(), ...d }));
  }
  return memory
    .slice()
    .reverse()
    .slice(0, limit)
    .map(({ result, ...rest }) => rest);
}

export async function getScan(id) {
  if (isMongo()) {
    const doc = await ScanModel.findById(id).lean();
    return doc ? { id: doc._id.toString(), ...doc } : null;
  }
  return memory.find((m) => m.id === id) || null;
}

export default ScanModel;
