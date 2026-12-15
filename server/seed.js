import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import Product from './models/Product.js';
import User from './models/User.js';
import { catalog } from './catalog.js';

// Default behaviour: --refresh so the full Wig Warehouse catalogue is applied.
// Pass --no-refresh to only insert missing products (preserves admin edits and reviews).
if (process.argv.includes('--setup')) {
  await import('./configure.js');
} else try {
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

  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
    const existing = await User.findOne({ email }).select('+password');
    if (existing) {
      existing.name = process.env.ADMIN_NAME || existing.name || 'Cee Hairs Admin';
      existing.password = process.env.ADMIN_PASSWORD;
      existing.isAdmin = true;
      await existing.save();
      console.log(`✅ Admin updated: ${email}`);
    } else {
      await User.create({
        name: process.env.ADMIN_NAME || 'Cee Hairs Admin',
        email,
        password: process.env.ADMIN_PASSWORD,
        isAdmin: true,
      });
      console.log(`✅ Admin created: ${email}`);
    }
  } else if (process.env.FIRST_ADMIN_EMAIL) {
    const email = process.env.FIRST_ADMIN_EMAIL.trim().toLowerCase();
    const promoted = await User.findOneAndUpdate({ email }, { $set: { isAdmin: true } }, { new: true });
    console.log(promoted ? `✅ Promoted to admin: ${email}` : `⚠️ No user found for FIRST_ADMIN_EMAIL=${email}`);
  }
} catch (err) { console.error('Seeding failed:', err.message); process.exitCode = 1; }
finally { await mongoose.disconnect(); }
