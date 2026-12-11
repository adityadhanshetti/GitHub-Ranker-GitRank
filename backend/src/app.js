import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { clerk } from './middleware/auth.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { githubWebhook } from './controllers/webhook.controller.js';
import routes from './routes/index.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: env.clientUrl.split(',').map((o) => o.trim().replace(/\/+$/, '')), credentials: true }));
  if (!env.isProd) app.use(morgan('dev'));
  else app.use(morgan('combined'));

  // Webhook needs the raw body for signature verification, so it is mounted before express.json.
  app.post('/api/webhooks/github', express.raw({ type: 'application/json', limit: '1mb' }), githubWebhook);

  app.use(express.json({ limit: '100kb' }));
  app.get('/api/health', (req, res) => res.json({ ok: true, demoAuth: env.demoAuth }));
  app.use('/api', apiLimiter, clerk, routes);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
