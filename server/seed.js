import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import Product from './models/Product.js';
import { catalog } from './catalog.js';

// Safe to run again after a deploy without overwriting admin inventory or reviews.
const host = process.env.FIRST_ADMIN_EMAIL?.trim().toLowerCase();
if (!host) console.log('Optional: set FIRST_ADMIN_EMAIL, then sign up with it to receive admin access.');
try {
  await connectDB();
  const updates = catalog.products.map(product => ({ updateOne: { filter: { slug: product.slug }, update: { $setOnInsert: product }, upsert: true } }));
  const result = await Product.bulkWrite(updates, { ordered: false });
  console.log(`Catalogue ready: ${result.upsertedCount} added, ${result.matchedCount} existing intact.`);
} catch (err) { console.error('Seeding failed:', err.message); process.exitCode = 1; }
finally { await mongoose.disconnect(); }
