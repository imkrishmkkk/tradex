// index.js — Tradex Express server entry point.
// Boots the DB (or in-memory fallback), mounts the scan + auth routers, and
// serves the built React client in production.

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB, dbMode } from './models/db.js';
import scanRouter from './routes/scan.js';
import authRouter from './routes/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 5000;

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Lightweight request log.
app.use((req, _res, next) => {
  if (req.path.startsWith('/api')) console.log(`${req.method} ${req.path}`);
  next();
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', db: dbMode(), uptime: process.uptime() });
});

app.use('/api/scan', scanRouter);
app.use('/api/auth', authRouter);

// Serve the built client in production (client/dist).
const clientDist = path.resolve(__dirname, '../client/dist');
app.use(express.static(clientDist));
app.get(/^(?!\/api).*/, (req, res, next) => {
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) next();
  });
});

async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`\n  Tradex API listening on http://localhost:${PORT}`);
    console.log(`  Data provider default: ${(process.env.DATA_PROVIDER || 'sample')}`);
    console.log(`  DB mode: ${dbMode()}\n`);
  });
}

start();

export default app;
