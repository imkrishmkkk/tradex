# 📈 Tradex — Daily NSE F&O Market Scanner

Tradex is a MERN (MongoDB · Express · React · Node) web app that scans the
NSE Futures & Options universe (~165 stocks) once a day and renders the result
as a single market infographic: breadth, sector rotation, gainers/losers,
tradeable setups, tomorrow's gap watch, F&O OI buildup and pre-market movers.

It runs **out of the box with synthetic demo data** — no database, no login,
no internet. Flip a toggle to wire it to **live Upstox data** when you want it.

> ⚠️ Educational tool. Not investment advice.

---

## ✨ Features

- **F&O universe** — ~165 NSE derivative stocks tagged with sector + index
  (NIFTY 50 / Bank Nifty / Fin Nifty / Next 50).
- **Pure-JS analytics** (no native deps):
  - `indicators.js` — SMA, EMA, RSI, ATR, volume ratio, 52-week distance.
  - `setups.js` — VCP, Cup & Handle, Momentum, Breakout, Pullback detectors,
    each scored 0–100.
  - `anticipation.js` — CPR / floor-trader pivots, closing strength,
    NR7 / inside-bar compression, relative-strength rating, and a **signed
    overnight-edge score** (−100…+100) ranking gap-up vs gap-down odds.
  - `derivatives.js` — price × OI → long/short buildup, OI change %, futures basis.
  - `premarket.js` — pre-open (09:00–09:08) gap scanner.
  - `engine.js` — runs a full scan → breadth, sector rotation, gainers/losers,
    candidates, tomorrow's gap watch, OI buildup, pre-market, takeaways.
- **Two pluggable data providers** behind one interface:
  - `sample` — deterministic synthetic data from a seeded PRNG (works offline).
  - `upstox` — live data via axios (instruments master, v3 historical candles,
    nearest-expiry futures with OI, pre-open quotes) using the daily OAuth flow.
- **Mongoose models** (`Scan`, `Token`) with an automatic **in-memory fallback**
  when `MONGODB_URI` is not set.
- **React + Vite dashboard** styled like a market infographic, with a
  Demo/Live toggle, Connect Upstox button, Run-scan button with progress, and a
  pre-market checkbox.

---

## 🚀 Quick start (demo data, zero config)

```bash
npm run install:all   # installs root + server + client deps
npm run dev           # runs Express (:5000) and Vite (:5173) together
```

Open **http://localhost:5173**. On first load Tradex auto-runs a demo scan, so
the board is never empty. No MongoDB and no Upstox account required.

> On Windows PowerShell, if `npm` is blocked by execution policy, run commands
> via `npm.cmd` (e.g. `npm.cmd run dev`).

### Scripts

| Command | What it does |
| --- | --- |
| `npm run install:all` | Install dependencies for root, server and client |
| `npm run dev` | Run server + client concurrently (development) |
| `npm run server` | Run only the Express API (`:5000`) |
| `npm run client` | Run only the Vite dev server (`:5173`) |
| `npm run build` | Build the client to `client/dist` |
| `npm start` | Start the server (serves the built client too) |

---

## 🏗 Project structure

```
tradex/
├── package.json            # root: install:all + concurrently dev script
├── .env.example            # all env vars (every one optional)
├── server/                 # Express API (ESM)
│   ├── index.js            # app entry, mounts routes, serves client/dist
│   ├── data/universe.js    # ~165 F&O stocks with sector + index tags
│   ├── lib/                # indicators, setups, anticipation, derivatives,
│   │                       #   premarket, engine
│   ├── providers/          # sample (offline) + upstox (live) + factory
│   ├── models/             # db (mongo/in-memory), Scan, Token
│   └── routes/             # scan.js, auth.js
└── client/                 # React + Vite dashboard
    └── src/
        ├── App.jsx
        ├── api.js
        ├── format.js
        └── components/      # Controls + Sections (all panels)
```

---

## 🔌 API

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/scan/run` | Run a scan. Body: `{ provider, premarket }` |
| GET | `/api/scan/latest` | Latest saved scan result |
| GET | `/api/scan/status` | Live progress of an in-flight scan |
| GET | `/api/scan/history` | Recent scan metadata |
| GET | `/api/scan/:id` | A specific saved scan |
| GET | `/api/auth/status` | Providers + Upstox connection status |
| GET | `/api/auth/upstox/login` | Redirect to the Upstox login dialog |
| GET | `/api/auth/upstox/callback` | OAuth callback → stores the daily token |
| GET | `/api/health` | Health + DB mode |

---

## 🟢 Going live with Upstox (optional)

1. Create an app at the [Upstox developer console](https://account.upstox.com/developer/apps).
2. Set the redirect URI to `http://localhost:5000/api/auth/upstox/callback`.
3. Copy `.env.example` to `server/.env` and fill in:

   ```env
   DATA_PROVIDER=upstox
   UPSTOX_API_KEY=your_api_key
   UPSTOX_API_SECRET=your_api_secret
   UPSTOX_REDIRECT_URI=http://localhost:5000/api/auth/upstox/callback
   # optional persistence:
   MONGODB_URI=mongodb://127.0.0.1:27017/tradex
   ```

4. In the UI, switch to **Live · Upstox** and click **Connect Upstox**.
   Upstox access tokens expire each trading day, so reconnect daily.

> Pre-market data is only populated by the live provider during the NSE
> pre-open window (~09:00–09:08 IST). The demo provider always synthesizes it.

---

## 🧠 How the overnight-edge score works

`anticipation.js` blends several signals into one signed number:

- **Closing strength** — where price closed within the day's range.
- **Relative strength** — multi-period return vs the NIFTY benchmark (1–99).
- **RSI(14) momentum** and **trend posture** vs the 20/50-day averages.
- **Position vs CPR** (above the top-central pivot is bullish, below is bearish).
- **Range compression** — NR7 / inside bars amplify the existing bias (a coiled
  spring is more likely to release in the direction of the trend).

Positive scores lean gap-up / follow-through long; negative scores lean gap-down.

---

## 🗄 Data persistence

- **No `MONGODB_URI`** → scans and the Upstox token live in memory (cleared on
  restart). Perfect for demos.
- **With `MONGODB_URI`** → scans and tokens persist in MongoDB via Mongoose.

---

## 📜 License

MIT — for educational use. Market data and any trading decisions are your own.
