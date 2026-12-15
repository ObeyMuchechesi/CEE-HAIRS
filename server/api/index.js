import { connectDB } from '../config/db.js';
import { createApp } from '../server.js';

const app = createApp();

export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (err) {
    console.error('Database connection failed:', err.message);
    return res.status(503).json({ message: 'The store is being configured. Please try again soon.' });
  }
  return app(req, res);
}
