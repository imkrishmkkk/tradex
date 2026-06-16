// Controls.jsx — the toolbar: data-source toggle, Connect Upstox, pre-market
// checkbox and the Run scan button (with inline progress).

import React from 'react';

export default function Controls({
  provider, setProvider,
  premarket, setPremarket,
  auth, onConnect,
  onRun, running, progress
}) {
  const upstoxConnected = auth?.upstox?.connected;
  const upstoxConfigured = auth?.upstox?.configured;
  const pct = progress?.total ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="controls">
      <div className="toggle" role="tablist" aria-label="Data source">
        <button
          role="tab"
          aria-selected={provider === 'sample'}
          className={provider === 'sample' ? 'active' : ''}
          onClick={() => setProvider('sample')}
        >
          🧪 Demo data
        </button>
        <button
          role="tab"
          aria-selected={provider === 'upstox'}
          className={provider === 'upstox' ? 'active' : ''}
          onClick={() => setProvider('upstox')}
        >
          🔴 Live · Upstox
        </button>
      </div>

      {provider === 'upstox' && (
        <button
          className={`btn connect ${upstoxConnected ? 'ok' : ''}`}
          onClick={onConnect}
          disabled={!upstoxConfigured}
          title={upstoxConfigured ? 'Authorize Upstox for today' : 'Set UPSTOX_API_KEY / SECRET in server .env'}
        >
          {upstoxConnected ? '✓ Upstox connected' : 'Connect Upstox'}
        </button>
      )}

      <label className="checkbox">
        <input
          type="checkbox"
          checked={premarket}
          onChange={(e) => setPremarket(e.target.checked)}
        />
        <span>⏱ Include pre-market</span>
      </label>

      <button className="btn run" onClick={onRun} disabled={running}>
        {running ? `Scanning… ${pct}%` : '▶ Run scan'}
      </button>

      {running && (
        <div className="progress" aria-label="scan progress">
          <div className="progress-bar" style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}
