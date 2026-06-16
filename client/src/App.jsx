import React, { useEffect, useRef, useState, useCallback } from 'react';
import api from './api.js';
import Controls from './components/Controls.jsx';
import {
  Hero, IndicesStrip, BreadthBar, Movers, TomorrowWatch,
  OIBuildup, PreMarket, SectorRotation, CupAndHandle, Candidates, Takeaways
} from './components/Sections.jsx';

export default function App() {
  const [provider, setProvider] = useState('sample');
  const [premarket, setPremarket] = useState(false);
  const [auth, setAuth] = useState(null);
  const [scan, setScan] = useState(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState(null);
  const [banner, setBanner] = useState(null);
  const pollRef = useRef(null);

  const loadAuth = useCallback(async () => {
    try { setAuth(await api.authStatus()); } catch { /* ignore */ }
  }, []);

  // On first load: read auth status, surface any Upstox callback result,
  // and show the latest saved scan (or auto-run a demo scan if none exists).
  useEffect(() => {
    loadAuth();
    const params = new URLSearchParams(window.location.search);
    const u = params.get('upstox');
    if (u === 'connected') { setBanner({ type: 'ok', msg: 'Upstox connected for today.' }); setProvider('upstox'); }
    else if (u === 'error') { setBanner({ type: 'err', msg: `Upstox connection failed: ${params.get('reason') || 'unknown'}` }); }
    if (u) window.history.replaceState({}, '', window.location.pathname);

    (async () => {
      try {
        const latest = await api.latest();
        setScan(latest);
        if (latest?.meta?.provider) setProvider(latest.meta.provider);
      } catch {
        runScan('sample', false); // first-run demo so the board is never empty
      }
    })();
    return () => clearInterval(pollRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pollStatus = useCallback(() => {
    clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const s = await api.status();
        setProgress(s.progress || { done: 0, total: 0 });
        if (!s.running) clearInterval(pollRef.current);
      } catch { /* ignore */ }
    }, 400);
  }, []);

  const runScan = useCallback(async (prov = provider, pm = premarket) => {
    setError(null);
    setRunning(true);
    setProgress({ done: 0, total: 0 });
    pollStatus();
    try {
      const result = await api.runScan({ provider: prov, premarket: pm });
      setScan(result);
    } catch (e) {
      setError(e.data?.code === 'NOT_CONNECTED'
        ? 'Upstox is not connected. Click "Connect Upstox" first, or switch to Demo data.'
        : e.message);
    } finally {
      setRunning(false);
      clearInterval(pollRef.current);
      loadAuth();
    }
  }, [provider, premarket, pollStatus, loadAuth]);

  const onConnect = useCallback(async () => {
    try {
      const { url } = await api.upstoxLoginUrl();
      window.location.href = url;
    } catch (e) {
      setError(e.message || 'Could not start Upstox login.');
    }
  }, []);

  return (
    <div className="app">
      <Hero meta={scan?.meta} breadth={scan?.breadth} />

      <Controls
        provider={provider}
        setProvider={setProvider}
        premarket={premarket}
        setPremarket={setPremarket}
        auth={auth}
        onConnect={onConnect}
        onRun={() => runScan(provider, premarket)}
        running={running}
        progress={progress}
      />

      {banner && <div className={`banner ${banner.type}`}>{banner.msg}<button onClick={() => setBanner(null)}>×</button></div>}
      {error && <div className="banner err">{error}<button onClick={() => setError(null)}>×</button></div>}

      {!scan ? (
        <div className="loading">{running ? 'Running first scan…' : 'Loading market…'}</div>
      ) : (
        <main className="dashboard">
          <IndicesStrip indices={scan.indices} />
          <BreadthBar breadth={scan.breadth} />
          <Movers gainers={scan.gainers} losers={scan.losers} />
          <TomorrowWatch tomorrow={scan.tomorrow} />
          <OIBuildup oiBuildup={scan.oiBuildup} />
          <PreMarket premarket={scan.premarket} />
          <SectorRotation sectors={scan.sectors} />
          <CupAndHandle rows={scan.cupAndHandle} />
          <Candidates rows={scan.candidates} />
          <Takeaways items={scan.takeaways} />
        </main>
      )}

      <footer className="footer">
        Tradex · educational F&amp;O scanner · not investment advice ·
        data: {scan?.meta?.provider === 'upstox' ? 'Upstox (live)' : 'synthetic demo'}
      </footer>
    </div>
  );
}
