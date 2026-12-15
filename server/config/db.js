import 'dotenv/config';
import mongoose from 'mongoose';

let pendingConnection = null;

export async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (pendingConnection) return pendingConnection;
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI is not configured');
  const isLocal = /^mongodb:\/\/(?:127\.0\.0\.1|localhost)/.test(uri);
  pendingConnection = mongoose.connect(uri, {
    dbName: process.env.MONGO_DB || 'cee_hairs',
    serverSelectionTimeoutMS: 10000,
    tls: !isLocal,
    retryWrites: true,
  }).then(() => {
    console.log('MongoDB connected');
    return mongoose.connection;
  }).finally(() => {
    pendingConnection = null;
  });
  return pendingConnection;
}
