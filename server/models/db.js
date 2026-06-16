// models/db.js — Mongoose connection with a graceful in-memory fallback.
// If MONGODB_URI is set we connect to MongoDB; otherwise Tradex runs entirely
// in memory so the app works out of the box with no database.

import mongoose from 'mongoose';

let mode = 'memory'; // 'mongo' | 'memory'
let connected = false;

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    mode = 'memory';
    console.log('[db] No MONGODB_URI — using in-memory store (data is not persisted).');
    return { mode };
  }
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    mode = 'mongo';
    connected = true;
    console.log('[db] Connected to MongoDB.');
  } catch (err) {
    mode = 'memory';
    console.warn(`[db] MongoDB connection failed (${err.message}). Falling back to in-memory store.`);
  }
  return { mode };
}

export function dbMode() {
  return mode;
}

export function isMongo() {
  return mode === 'mongo' && connected;
}

export default connectDB;
