import { connectDB, disconnectDB } from '../config/db.js';
import { ensureSeedData } from './seedData.js';

async function main() {
  const force = process.argv.includes('--force');
  await connectDB();
  await ensureSeedData({ force });
  console.log('Database seeded successfully.');
  await disconnectDB();
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
