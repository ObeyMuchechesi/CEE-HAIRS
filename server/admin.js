#!/usr/bin/env node
// Create an admin account, or promote an existing shopper to admin.
// Usage: npm run admin -- --email you@example.com --password "at-least-8-chars" [--name "Your Name"]
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import { cleanEmail, cleanText, validEmail } from './pricing.js';

const arg = name => {
  const index = process.argv.indexOf(`--${name}`);
  return index > -1 ? process.argv[index + 1] : undefined;
};

try {
  const email = cleanEmail(arg('email') || process.env.ADMIN_EMAIL || '');
  const password = arg('password') || process.env.ADMIN_PASSWORD || '';
  const name = cleanText(arg('name') || process.env.ADMIN_NAME || 'Cee Hairs Admin', 70);
  if (!validEmail(email)) throw new Error('Pass a valid --email address.');
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) throw new Error('Pass a --password with 8 to 72 characters.');
  await connectDB();
  const existing = await User.findOne({ email }).select('+password +tokenVersion');
  if (existing) {
    existing.name = name;
    existing.password = password;
    existing.isAdmin = true;
    existing.tokenVersion = (existing.tokenVersion || 0) + 1;
    await existing.save();
    console.log(`Admin updated: ${email} (existing sessions were signed out).`);
  } else {
    await User.create({ name, email, password, isAdmin: true });
    console.log(`Admin created: ${email}`);
  }
} catch (err) {
  console.error('Admin setup failed:', err.message.replace(/mongodb(?:\+srv)?:\/\/[^@\s]+@/gi, '[redacted]@'));
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
