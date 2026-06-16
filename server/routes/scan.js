// routes/scan.js — scan lifecycle endpoints.
//   POST /api/scan/run      run a fresh scan (provider + premarket flags)
//   GET  /api/scan/latest   most recent scan result
//   GET  /api/scan/status   live progress of an in-flight scan
//   GET  /api/scan/history  recent scan metadata

import express from 'express';
import { getProvider } from '../providers/index.js';
import { runScan } from '../lib/engine.js';
import { saveScan, latestScan, listScans, getScan } from '../models/Scan.js';

const router = express.Router();

// Shared, single-flight scan status (the scanner is a global cron-like job).
const status = {
  running: false,
  provider: null,
  startedAt: null,
  progress: { done: 0, total: 0 },
  lastError: null,
  lastFinishedAt: null
};

router.get('/status', (req, res) => {
  res.json(status);
});

router.post('/run', async (req, res) => {
  if (status.running) {
    return res.status(409).json({ error: 'A scan is already running', status });
  }
  const providerName = (req.body?.provider || req.query.provider || process.env.DATA_PROVIDER || 'sample').toLowerCase();
  const premarket = req.body?.premarket === true || req.query.premarket === 'true';
  const provider = getProvider(providerName);

  // For live providers, ensure we're authenticated before committing.
  if (provider.requiresAuth()) {
    const ready = await provider.isReady();
    if (!ready) {
      return res.status(401).json({
        error: `${provider.getName()} is not connected. Connect the data source first.`,
        code: 'NOT_CONNECTED'
      });
    }
  }

  status.running = true;
  status.provider = provider.getName();
  status.startedAt = new Date().toISOString();
  status.progress = { done: 0, total: 0 };
  status.lastError = null;

  try {
    const result = await runScan(provider, {
      premarket,
      onProgress: (p) => { status.progress = p; }
    });
    const saved = await saveScan(result);
    status.running = false;
    status.lastFinishedAt = new Date().toISOString();
    res.json({ id: saved.id, ...result });
  } catch (err) {
    status.running = false;
    status.lastError = err.message;
    console.error('[scan] failed:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/latest', async (req, res) => {
  const doc = await latestScan();
  if (!doc) return res.status(404).json({ error: 'No scans yet. Run one first.' });
  res.json({ id: doc.id, ...doc.result });
});

router.get('/history', async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 50);
  const items = await listScans(limit);
  res.json({ items });
});

router.get('/:id', async (req, res) => {
  const doc = await getScan(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Scan not found' });
  res.json({ id: doc.id, ...doc.result });
});

export default router;
