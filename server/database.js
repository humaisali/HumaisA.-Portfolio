import mongoose from 'mongoose';
import { setTimeout as delay } from 'node:timers/promises';

let initialized = false;

export function databaseReady() {
  return initialized && mongoose.connection.readyState === 1;
}

export function requireDatabase(req, res, next) {
  if (req.app.locals.databaseReady()) return next();
  res.status(503).json({ message: 'Database temporarily unavailable. Please try again.' });
}

export function mountHealthRoutes(app) {
  app.locals.databaseReady = databaseReady;
  const health = (req, res) => res.json({
    status: databaseReady() ? 'ok' : 'degraded',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
  app.get('/api/health', health);
  app.get('/api/ready', requireDatabase, health);
}

export async function startDatabase(initialize) {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI is missing. Set it in the service environment and restart.');
    return;
  }

  // After the first successful connection the driver handles network reconnections.
  let connectedOnce = false;
  let retryMs = 1000;
  while (!initialized) {
    try {
      if (!connectedOnce) {
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
        connectedOnce = true;
      }
      if (initialize) await initialize();
      initialized = true;
      console.info('Portfolio database ready.');
    } catch (error) {
      const stage = connectedOnce ? 'initialization' : 'connection';
      console.error(`MongoDB ${stage} failed (${error.name}). Retrying in ${retryMs / 1000}s.`);
      await delay(retryMs);
      retryMs = Math.min(retryMs * 2, 30000);
    }
  }
}
