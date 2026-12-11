import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let memoryServer;

export async function connectDB() {
  let uri = env.mongoUri;
  if (!uri) {
    if (env.isProd) throw new Error('MONGODB_URI is required in production');
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('gitrank');
    logger.warn('MONGODB_URI not set: using an in-memory MongoDB (data is lost on restart)');
  }
  mongoose.set('strictQuery', true);
  // A URI without a database name makes MongoDB fall back to "test". Default to our own name,
  // but respect a database already named in the URI.
  const hasDbInUri = /^mongodb(\+srv)?:\/\/[^/]+\/[^/?]+/.test(uri);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000, ...(hasDbInUri ? {} : { dbName: env.mongoDbName }) });
  logger.info(`MongoDB connected (database: ${mongoose.connection.name})`);
  return { usingMemory: Boolean(memoryServer) };
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}
