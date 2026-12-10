import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MongoMemoryServer } from 'mongodb-memory-server';
import env from './config/env.js';
import { connectDB } from './config/db.js';
import { ensureSeedData } from './seed/seedData.js';
import app from './app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startStandalone() {
  const dbPath = path.resolve(__dirname, '../data/db');
  fs.mkdirSync(dbPath, { recursive: true });

  let uri = env.mongodbUri;
  let mongod = null;

  try {
    await connectDB(uri);
    console.log(`Connected to existing MongoDB at ${uri}`);
  } catch {
    console.log('Local MongoDB service not detected; starting embedded persistent MongoDB...');
    mongod = await MongoMemoryServer.create({
      instance: {
        dbPath,
        storageEngine: 'wiredTiger',
        dbName: 'hassle_free_visa',
      },
    });
    uri = mongod.getUri();
    await connectDB(uri);
    console.log(`Embedded persistent MongoDB ready at ${uri}`);
  }

  await ensureSeedData();
  const server = app.listen(env.port, () => {
    console.log(`Hassle-Free Visa API running on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    server.close();
    if (mongod) await mongod.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startStandalone().catch((err) => {
  console.error('Failed to start standalone server:', err.message);
  process.exit(1);
});
