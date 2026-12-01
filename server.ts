import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from './server/src/config/env.ts';
import { listOrders } from './server/src/controllers/bidsController.ts';
import { requireAuth } from './server/src/middleware/auth.ts';
import aiRoutes from './server/src/routes/aiRoutes.ts';
import authRoutes from './server/src/routes/authRoutes.ts';
import bidsRoutes from './server/src/routes/bidsRoutes.ts';
import equipmentRoutes from './server/src/routes/equipmentRoutes.ts';
import eventsRoutes from './server/src/routes/eventsRoutes.ts';
import marketRoutes from './server/src/routes/marketRoutes.ts';
import notificationsRoutes from './server/src/routes/notificationsRoutes.ts';
import productsRoutes from './server/src/routes/productsRoutes.ts';
import rewardsRoutes from './server/src/routes/rewardsRoutes.ts';
import walletRoutes from './server/src/routes/walletRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '3mb' }));

  // Explicit CORS allowlist for split deployments (Vercel frontend + Render backend)
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && env.clientOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'AgriDirect API',
      geminiConfigured: Boolean(env.geminiApiKey && env.geminiApiKey !== 'MY_GEMINI_API_KEY'),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/products', productsRoutes);
  app.use('/api/bids', bidsRoutes);
  app.get('/api/orders', requireAuth, listOrders);
  app.use('/api/ai', aiRoutes);
  app.use('/api/market', marketRoutes);
  app.use('/api/rewards', rewardsRoutes);
  app.use('/api/wallet', walletRoutes);
  app.use('/api/equipment', equipmentRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/events', eventsRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (env.nodeEnv !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled Express error:', err);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  app.listen(env.port, '0.0.0.0', () => {
    console.log(`AgriDirect server listening on http://0.0.0.0:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AgriDirect server:', err);
  process.exit(1);
});
