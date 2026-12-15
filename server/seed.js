import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import Product from './models/Product.js';
import { catalog } from './catalog.js';

// Default behaviour: --refresh so the full Wig Warehouse catalogue is applied.
// Pass --no-refresh to only insert missing products (preserves admin edits and reviews).
try {
  await connectDB();
  const noRefresh = process.argv.includes('--no-refresh');
  const refresh = !noRefresh;
  const updates = catalog.products.map(product => ({
    updateOne: {
      filter: { slug: product.slug },
      update: refresh ? { $set: product } : { $setOnInsert: product },
      upsert: true,
    },
  }));
  const result = await Product.bulkWrite(updates, { ordered: false });
  console.log(refresh
    ? `✅ Catalogue refreshed: ${result.upsertedCount} added, ${result.modifiedCount} updated, ${result.matchedCount} matched.`
    : `✅ Catalogue ready: ${result.upsertedCount} added, ${result.matchedCount} existing intact.`);
} catch (err) { console.error('Seeding failed:', err.message); process.exitCode = 1; }
finally { await mongoose.disconnect(); }
