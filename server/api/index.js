import { connectDB } from '../config/db.js';
import { createApp } from '../server.js';

const app = createApp();

export default async function handler(req, res) {
  await connectDB();
  return app(req, res);
}
