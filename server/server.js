import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { rateLimit } from 'express-rate-limit';
import { connectDB } from './config/db.js';
import products from './routes/products.js';
import users from './routes/users.js';
import orders from './routes/orders.js';
import content from './routes/content.js';
import payments, { paymentWebhook } from './routes/payments.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const origins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map(s => s.trim()).filter(Boolean);
export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet({ contentSecurityPolicy: false, crossOriginOpenerPolicy: false }));
  app.use(cors({ origin: origins, methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization'] }));
  app.post('/api/payments/webhook', express.raw({ type: 'application/json', limit: '100kb' }), paymentWebhook);
  app.use(express.json({ limit: '100kb' }));
  // Live polling uses GET requests, so only limit writes to keep read polling responsive.
  const limits = rateLimit({ windowMs: 15 * 60 * 1000, max: process.env.NODE_ENV === 'test' ? 10000 : 600, skip: req => req.method === 'GET', standardHeaders: 'draft-7', legacyHeaders: false });
  app.use('/api', limits);
  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 25, skipSuccessfulRequests: true, standardHeaders: 'draft-7', legacyHeaders: false, message: { message: 'Too many sign-in attempts. Please wait a few minutes.' } });
  app.use('/api/users/register', authLimiter);
  app.use('/api/users/login', authLimiter);
  app.use('/api/users/admin-login', authLimiter);
  app.use('/api/users/password', authLimiter);
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.startsWith('replace-')) {
    app.use('/api', (_, res) => res.status(503).json({ message: 'The store is being configured. Please try again soon.' }));
    return app;
  }
  app.use('/api/products', products);
  app.use('/api/users', users);
  app.use('/api/orders', orders);
  app.use('/api/content', content);
  app.use('/api/payments', payments);
  app.get('/api/health', (_, res) => res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({ ok: mongoose.connection.readyState === 1, database: mongoose.connection.readyState === 1 ? 'connected' : 'unavailable', cardPayments: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET), webhook: Boolean(process.env.STRIPE_WEBHOOK_SECRET) }));
  app.use('/api', (_, res) => res.status(404).json({ message: 'API route not found.' }));
  const dist = path.resolve(here, '../client/dist');
  // Render the app from either the built client or the API-only development server.
  if (fs.existsSync(dist)) {
    app.use(express.static(dist, { index: false, setHeaders(res, name) { if (name.endsWith('.html') || name.endsWith('sw.js')) res.setHeader('Cache-Control', 'no-cache'); } }));
    app.get('*', (_, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.use((err, req, res, _next) => {
    if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request is too large.' });
    if (err.status && err.status >= 400 && err.status < 500) return res.status(err.status).json({ message: err.status === 400 ? 'Check the submitted details.' : 'Could not complete that request.' });
    if (err instanceof mongoose.Error.ValidationError) return res.status(400).json({ message: Object.values(err.errors)[0]?.message || 'Check the submitted details.' });
    if (err instanceof mongoose.Error.CastError) return res.status(404).json({ message: 'That item could not be found.' });
    if (err.code === 11000) return res.status(409).json({ message: err.keyPattern?.slug ? 'That product slug already exists.' : 'An account with this email already exists.' });
    if (err.type === 'StripeInvalidRequestError' || err.type === 'StripeAuthenticationError') return res.status(502).json({ message: 'Card checkout is not available right now. No payment was taken. Please use cash on delivery or retry later.' });
    console.error('Request failed:', err.message);
    return res.status(500).json({ message: 'Something went wrong on our side. Please try again.' });
  });
  return app;
}

export async function start() {
  try {
    await connectDB();
    const port = Number(process.env.PORT) || 5000;
    const app = createApp();
    app.listen(port, () => console.log(`Cee Hairs API listening at http://localhost:${port}`));
    return app;
  } catch (err) { console.error('Could not start:', err.message); process.exitCode = 1; }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) start();
