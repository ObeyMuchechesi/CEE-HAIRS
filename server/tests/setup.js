import { MongoMemoryServer } from 'mongodb-memory-server';

const server = await MongoMemoryServer.create({ instance: { dbName: 'cee_hairs_test' } });
process.env.MONGO_URI = server.getUri('cee_hairs_test');
process.env.MONGO_DB = 'cee_hairs_test';
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-signing-tokens-1234';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.NODE_ENV = 'test';
process.env.__TEST_MONGO__ = server.getUri();
export const mongoServer = server;
