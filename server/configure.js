#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import mongoose from 'mongoose';

const file = path.resolve('.env');
if (fs.existsSync(file)) {
  console.error('.env already exists. Update it directly; this setup will not overwrite configuration.');
  process.exit(1);
}
const rl = readline.createInterface({ input: stdin, output: stdout });
try {
  const uri = (await rl.question('Atlas connection string (hidden input is recommended in a private terminal): ')).trim();
  if (!/^mongodb(?:\+srv)?:\/\//.test(uri)) throw new Error('Expected a MongoDB or MongoDB SRV connection string. For a hidden prompt, set MONGO_URI in server/.env.');
  const db = (await rl.question('Database name [cee_hairs]: ')).trim() || 'cee_hairs';
  process.env.MONGO_DB = db;
  await mongoose.connect(uri, { dbName: db, serverSelectionTimeoutMS: 10000 }).then(() => mongoose.connection.db.command({ ping: 1 })).finally(() => mongoose.disconnect());
  const secret = (await import('node:crypto')).randomBytes(48).toString('hex');
  fs.writeFileSync(file, `MONGO_URI=${JSON.stringify(uri)}\nMONGO_DB=${db}\nJWT_SECRET=${secret}\nCLIENT_URL=http://localhost:5173\nPORT=5000\n`, { mode: 0o600 });
  console.log('Connection verified. Created server/.env with an independent JWT secret.');
} catch (err) {
  console.error(err.message.replace(/mongodb(?:\+srv)?:\/\/[^@\s]+@/gi, '[redacted]@'));
  process.exitCode = 1;
} finally { rl.close(); }
