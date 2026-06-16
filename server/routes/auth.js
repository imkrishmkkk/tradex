// routes/auth.js — data-source connection + Upstox daily OAuth flow.
//   GET /api/auth/status            which providers are available / connected
//   GET /api/auth/upstox/login      redirect to the Upstox login dialog
//   GET /api/auth/upstox/callback   exchange ?code for a token, store it

import express from 'express';
import { listProviders } from '../providers/index.js';
import { upstoxLoginUrl, exchangeCodeForToken } from '../providers/upstox.js';
import { saveToken, tokenStatus, clearToken } from '../models/Token.js';

const router = express.Router();

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

function upstoxConfig() {
  return {
    apiKey: process.env.UPSTOX_API_KEY,
    apiSecret: process.env.UPSTOX_API_SECRET,
    redirectUri: process.env.UPSTOX_REDIRECT_URI || 'http://localhost:5000/api/auth/upstox/callback'
  };
}

router.get('/status', async (req, res) => {
  const upstox = await tokenStatus('upstox');
  const cfg = upstoxConfig();
  res.json({
    providers: listProviders(),
    default: (process.env.DATA_PROVIDER || 'sample').toLowerCase(),
    upstox: {
      configured: !!(cfg.apiKey && cfg.apiSecret),
      connected: upstox.connected,
      issuedAt: upstox.issuedAt || null,
      expiresAt: upstox.expiresAt || null
    }
  });
});

router.get('/upstox/login', (req, res) => {
  const cfg = upstoxConfig();
  if (!cfg.apiKey || !cfg.apiSecret) {
    return res.status(400).json({
      error: 'Upstox not configured. Set UPSTOX_API_KEY, UPSTOX_API_SECRET and UPSTOX_REDIRECT_URI.'
    });
  }
  const url = upstoxLoginUrl({ apiKey: cfg.apiKey, redirectUri: cfg.redirectUri });
  // Allow either a direct redirect or returning the URL as JSON.
  if (req.query.json === 'true') return res.json({ url });
  res.redirect(url);
});

router.get('/upstox/callback', async (req, res) => {
  const { code, error } = req.query;
  if (error) {
    return res.redirect(`${CLIENT_URL}/?upstox=error&reason=${encodeURIComponent(String(error))}`);
  }
  if (!code) {
    return res.redirect(`${CLIENT_URL}/?upstox=error&reason=missing_code`);
  }
  const cfg = upstoxConfig();
  try {
    const data = await exchangeCodeForToken({ code: String(code), ...cfg });
    if (!data?.access_token) throw new Error('No access_token returned');
    await saveToken('upstox', data.access_token, {
      email: data.email,
      userId: data.user_id
    });
    res.redirect(`${CLIENT_URL}/?upstox=connected`);
  } catch (err) {
    console.error('[auth] Upstox token exchange failed:', err.message);
    res.redirect(`${CLIENT_URL}/?upstox=error&reason=${encodeURIComponent(err.message)}`);
  }
});

router.post('/upstox/logout', async (req, res) => {
  await clearToken('upstox');
  res.json({ ok: true });
});

export default router;
