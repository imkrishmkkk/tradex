// Sections.jsx — every infographic panel on the Tradex dashboard.

import React from 'react';
import {
  fmtPct, fmtPrice, fmtNum, fmtCompact,
  changeClass, biasClass, buildupColor, timeAgo
} from '../format.js';

/* ── Hero ──────────────────────────────────────────────────────────── */
export function Hero({ meta, breadth }) {
  return (
    <header className="hero">
      <div className="hero-left">
        <div className="logo">📈 Tradex</div>
        <div className="tagline">Daily NSE F&amp;O Market Scanner</div>
      </div>
      {meta && (
        <div className="hero-right">
          <span className={`pill ${meta.provider === 'upstox' ? 'live' : 'demo'}`}>
            {meta.provider === 'upstox' ? '🔴 LIVE' : '🧪 DEMO'}
          </span>
          <span className={`pill tone-${breadth?.breadthTone}`}>
            Breadth {breadth?.breadthScore}%
          </span>
          <span className="meta-time">{timeAgo(meta.generatedAt)}</span>
          <span className="meta-sub">{meta.universeSize} F&amp;O names · {meta.durationMs}ms</span>
        </div>
      )}
    </header>
  );
}

/* ── Indices strip ─────────────────────────────────────────────────── */
export function IndicesStrip({ indices }) {
  if (!indices?.length) return null;
  return (
    <section className="indices">
      {indices.map((ix) => (
        <div key={ix.key} className={`index-card ${changeClass(ix.changePct)}`}>
          <div className="index-name">{ix.label}</div>
          <div className="index-change">{fmtPct(ix.changePct)}</div>
          <div className="index-breadth">
            <span className="up">▲ {ix.advancers}</span>
            <span className="down">▼ {ix.decliners}</span>
          </div>
        </div>
      ))}
    </section>
  );
}

/* ── Breadth bar ───────────────────────────────────────────────────── */
export function BreadthBar({ breadth }) {
  if (!breadth) return null;
  const total = breadth.advancers + breadth.decliners + breadth.unchanged || 1;
  const advW = (breadth.advancers / total) * 100;
  const decW = (breadth.decliners / total) * 100;
  return (
    <Panel title="Market Breadth" emoji="⚖️">
      <div className="breadth-bar">
        <div className="seg up" style={{ width: `${advW}%` }} />
        <div className="seg down" style={{ width: `${decW}%` }} />
      </div>
      <div className="breadth-legend">
        <span className="up">▲ {breadth.advancers} advancing</span>
        <span className="ratio">A/D {breadth.advDeclRatio}</span>
        <span className="down">▼ {breadth.decliners} declining</span>
      </div>
      <div className="breadth-stats">
        <Stat label="Breadth" value={`${breadth.breadthScore}%`} tone={breadth.breadthTone} />
        <Stat label="RSI ≥ 60" value={breadth.aboveRsi60} />
        <Stat label="Near 52w high" value={breadth.nearHigh} />
      </div>
    </Panel>
  );
}

/* ── Gainers / Losers ──────────────────────────────────────────────── */
export function Movers({ gainers, losers }) {
  return (
    <div className="grid-2">
      <Panel title="Top Gainers" emoji="🚀">
        <MoverList rows={gainers} />
      </Panel>
      <Panel title="Top Losers" emoji="🩸">
        <MoverList rows={losers} />
      </Panel>
    </div>
  );
}

function MoverList({ rows }) {
  if (!rows?.length) return <Empty />;
  return (
    <ul className="mover-list">
      {rows.map((r) => (
        <li key={r.symbol}>
          <span className="sym">{r.symbol}</span>
          <span className="sector-tag">{r.sector}</span>
          <span className="ltp">{fmtPrice(r.ltp)}</span>
          <span className={`chg ${changeClass(r.changePct)}`}>{fmtPct(r.changePct)}</span>
        </li>
      ))}
    </ul>
  );
}

/* ── Tomorrow's Watch (overnight edge) ─────────────────────────────── */
export function TomorrowWatch({ tomorrow }) {
  const { gapUp = [], gapDown = [] } = tomorrow || {};
  return (
    <Panel title="Tomorrow's Watch" emoji="🔮" subtitle="Signed overnight-edge ranking · gap-up vs gap-down lean">
      <div className="grid-2">
        <div>
          <h4 className="col-head up">Gap-up edge</h4>
          <EdgeList rows={gapUp} />
        </div>
        <div>
          <h4 className="col-head down">Gap-down edge</h4>
          <EdgeList rows={gapDown} />
        </div>
      </div>
    </Panel>
  );
}

function EdgeList({ rows }) {
  if (!rows?.length) return <Empty text="No edge today" />;
  return (
    <ul className="edge-list">
      {rows.map((r) => (
        <li key={r.symbol}>
          <div className="edge-main">
            <span className="sym">{r.symbol}</span>
            <span className={`edge-badge ${biasClass(r.bias)}`}>
              {r.edgeScore > 0 ? '+' : ''}{r.edgeScore}
            </span>
          </div>
          <div className="edge-meta">
            <span className="label">{r.label}</span>
            {r.nr7 && <span className="chip">NR7</span>}
            {r.insideBar && <span className="chip">Inside</span>}
            <span className="chip rs">RS {r.rsRating}</span>
            <span className="chip cs">Close {r.closingStrength}%</span>
          </div>
          <div className="edge-pivots">
            <span>P {fmtNum(r.pivot)}</span>
            <span className="up">R1 {fmtNum(r.r1)}</span>
            <span className="down">S1 {fmtNum(r.s1)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ── F&O OI Buildup ────────────────────────────────────────────────── */
export function OIBuildup({ oiBuildup }) {
  if (!oiBuildup) return null;
  const cols = [
    { key: 'longs', title: 'Long Buildup', emoji: '🟢' },
    { key: 'shorts', title: 'Short Buildup', emoji: '🔴' },
    { key: 'covering', title: 'Short Covering', emoji: '🟡' },
    { key: 'unwinding', title: 'Long Unwinding', emoji: '🟠' }
  ];
  const any = cols.some((c) => (oiBuildup[c.key] || []).length);
  return (
    <Panel title="F&O OI Buildup" emoji="🧮" subtitle="Price × Open Interest classification">
      {!any ? <Empty text="Derivatives data unavailable" /> : (
        <div className="grid-4">
          {cols.map((c) => (
            <div key={c.key} className="oi-col">
              <h4 className={`oi-head ${buildupColor(c.title)}`}>{c.emoji} {c.title}</h4>
              <ul className="oi-list">
                {(oiBuildup[c.key] || []).map((s) => (
                  <li key={s.symbol}>
                    <span className="sym">{s.symbol}</span>
                    <span className={`chg ${changeClass(s.priceChangePct)}`}>{fmtPct(s.priceChangePct)}</span>
                    <span className="oi">OI {fmtPct(s.oiChangePct)}</span>
                    <span className={`basis ${s.basis.state}`}>{s.basis.state === 'premium' ? '▲' : s.basis.state === 'discount' ? '▼' : '–'}</span>
                  </li>
                ))}
                {!(oiBuildup[c.key] || []).length && <li className="muted">—</li>}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

/* ── Pre-Market Movers ─────────────────────────────────────────────── */
export function PreMarket({ premarket }) {
  if (!premarket?.available) {
    return (
      <Panel title="Pre-Market Movers" emoji="⏱" subtitle="Pre-open (09:00–09:08) gap scanner">
        <Empty text="Run a scan with 'Include pre-market' enabled (live: during the pre-open window)." />
      </Panel>
    );
  }
  const s = premarket.summary;
  return (
    <Panel title="Pre-Market Movers" emoji="⏱" subtitle={`Pre-open gaps · tone: ${s?.tone}`}>
      <div className="grid-2">
        <div>
          <h4 className="col-head up">Gap-up</h4>
          <PreList rows={premarket.gapUps} />
        </div>
        <div>
          <h4 className="col-head down">Gap-down</h4>
          <PreList rows={premarket.gapDowns} />
        </div>
      </div>
    </Panel>
  );
}

function PreList({ rows }) {
  if (!rows?.length) return <Empty text="None" />;
  return (
    <ul className="mover-list">
      {rows.map((r) => (
        <li key={r.symbol}>
          <span className="sym">{r.symbol}</span>
          <span className="ltp">{fmtPrice(r.preOpenPrice)}</span>
          <span className={`chg ${changeClass(r.gapPct)}`}>{fmtPct(r.gapPct)}</span>
          <span className={`mag ${r.magnitude}`}>{r.magnitude}</span>
        </li>
      ))}
    </ul>
  );
}

/* ── Sector Rotation ───────────────────────────────────────────────── */
export function SectorRotation({ sectors }) {
  if (!sectors?.length) return null;
  const max = Math.max(...sectors.map((s) => Math.abs(s.avgChange)), 0.5);
  return (
    <Panel title="Sector Rotation" emoji="🔄" subtitle="Average move by sector · money in vs money out">
      <div className="sector-bars">
        {sectors.map((s) => {
          const w = (Math.abs(s.avgChange) / max) * 50;
          const pos = s.avgChange >= 0;
          return (
            <div className="sector-row" key={s.sector}>
              <span className="sector-label" title={`${s.advancers}↑ / ${s.decliners}↓ · RS ${s.avgRs}`}>{s.sector}</span>
              <div className="sector-track">
                <div className="mid" />
                <div
                  className={`sector-fill ${pos ? 'up' : 'down'}`}
                  style={{ width: `${w}%`, [pos ? 'left' : 'right']: '50%' }}
                />
              </div>
              <span className={`sector-val ${changeClass(s.avgChange)}`}>{fmtPct(s.avgChange)}</span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

/* ── Cup & Handle watch ────────────────────────────────────────────── */
export function CupAndHandle({ rows }) {
  return (
    <Panel title="Cup &amp; Handle Watch" emoji="☕" subtitle="Rounded bases coiling under the rim">
      {!rows?.length ? <Empty text="No cup-and-handle formations detected" /> : (
        <ul className="ch-list">
          {rows.map((r) => (
            <li key={r.symbol}>
              <div className="ch-top">
                <span className="sym">{r.symbol}</span>
                <span className="score">{r.score}</span>
              </div>
              <div className="ch-meta">
                <span className="ltp">{fmtPrice(r.ltp)}</span>
                <span className="trigger">⤴ trigger {fmtNum(r.trigger)}</span>
              </div>
              <div className="ch-reason">{r.reason}</div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/* ── Tradeable candidates table ────────────────────────────────────── */
export function Candidates({ rows }) {
  return (
    <Panel title="Tradeable Candidates" emoji="🎯" subtitle="Highest-conviction setups (score ≥ 60)">
      {!rows?.length ? <Empty text="No setups cleared the score filter" /> : (
        <div className="table-wrap">
          <table className="cand-table">
            <thead>
              <tr>
                <th>Symbol</th><th>Setup</th><th>Score</th><th>LTP</th>
                <th>Chg</th><th>RSI</th><th>RS</th><th>Edge</th><th>Trigger</th><th>Why</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.symbol}>
                  <td className="sym-cell">
                    <span className="sym">{r.symbol}</span>
                    <span className="sector-tag">{r.sector}</span>
                  </td>
                  <td><span className="setup-tag">{r.setup}</span></td>
                  <td><ScoreBar score={r.score} /></td>
                  <td>{fmtPrice(r.ltp)}</td>
                  <td className={changeClass(r.changePct)}>{fmtPct(r.changePct)}</td>
                  <td>{r.rsi}</td>
                  <td>{r.rsRating}</td>
                  <td>
                    <span className={`edge-badge sm ${biasClass(r.edgeBias)}`}>
                      {r.edgeScore > 0 ? '+' : ''}{r.edgeScore}
                    </span>
                  </td>
                  <td>{r.trigger ? fmtNum(r.trigger) : '–'}</td>
                  <td className="why">{r.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function ScoreBar({ score }) {
  return (
    <div className="score-bar" title={`${score}/100`}>
      <div className="score-fill" style={{ width: `${score}%` }} />
      <span>{score}</span>
    </div>
  );
}

/* ── Key takeaways ─────────────────────────────────────────────────── */
export function Takeaways({ items }) {
  if (!items?.length) return null;
  return (
    <Panel title="Key Takeaways" emoji="📝">
      <ul className="takeaways">
        {items.map((t, i) => <li key={i}>{t}</li>)}
      </ul>
    </Panel>
  );
}

/* ── Reusable bits ─────────────────────────────────────────────────── */
export function Panel({ title, emoji, subtitle, children }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h3>{emoji && <span className="emoji">{emoji}</span>}{title}</h3>
        {subtitle && <p className="subtitle">{subtitle}</p>}
      </div>
      <div className="panel-body">{children}</div>
    </section>
  );
}

function Stat({ label, value, tone }) {
  return (
    <div className={`stat ${tone ? `tone-${tone}` : ''}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

function Empty({ text = 'No data' }) {
  return <div className="empty">{text}</div>;
}
