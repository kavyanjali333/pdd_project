import env, { validateProductionEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import { ensureSeedData } from './seed/seedData.js';
import app from './app.js';

async function start() {
  try {
    validateProductionEnv();
    await connectDB(env.mongodbUri);
    await ensureSeedData({ includeDemoUsers: !env.isProd });
    app.listen(env.port, () => {
      console.log(`Hassle-Free Visa API running in ${env.nodeEnv} mode on port ${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
