// api.js — thin fetch wrapper around the Tradex backend.

async function json(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || res.statusText), { status: res.status, data });
  return data;
}

export const api = {
  health: () => fetch('/api/health').then(json),

  authStatus: () => fetch('/api/auth/status').then(json),

  upstoxLoginUrl: () => fetch('/api/auth/upstox/login?json=true').then(json),

  runScan: ({ provider, premarket }) =>
    fetch('/api/scan/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, premarket })
    }).then(json),

  latest: () => fetch('/api/scan/latest').then(json),

  status: () => fetch('/api/scan/status').then(json),

  history: (limit = 20) => fetch(`/api/scan/history?limit=${limit}`).then(json)
};

export default api;
