// Resets the database to the demo data. Run with `npm run db:seed`.
import { drizzle } from 'drizzle-orm/node-postgres';
import { seed } from './seed-runner.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
  throw new Error('Refusing to wipe a production database. Pass --force if you really mean it.');
}

const db = drizzle(url);
try {
  await seed(db);
} finally {
  await db.$client.end();
}
