import 'dotenv/config';
import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI is not configured');
  const isLocal = /^mongodb:\/\/(?:127\.0\.0\.1|localhost)/.test(uri);
  await mongoose.connect(uri, {
    dbName: process.env.MONGO_DB || 'cee_hairs',
    serverSelectionTimeoutMS: 10000,
    tls: !isLocal,
    retryWrites: true,
  });
  console.log('MongoDB connected');
  return mongoose.connection;
}
