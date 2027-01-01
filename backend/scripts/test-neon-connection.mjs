/**
 * Tests the Neon database connection before running migrations.
 * 
 * Usage:
 *   NEON_URL="postgresql://..." node scripts/test-neon-connection.mjs
 */
import pg from 'pg';

const url = process.env.NEON_URL;

if (!url) {
  console.error('❌ NEON_URL environment variable is required');
  console.error('Usage: NEON_URL="postgresql://..." node scripts/test-neon-connection.mjs');
  process.exit(1);
}

// Validate URL format
if (!url.startsWith('postgres://') && !url.startsWith('postgresql://')) {
  console.error('❌ NEON_URL must start with postgresql://');
  process.exit(1);
}

if (!url.includes('@ep-') && !url.includes('.neon.tech')) {
  console.warn('⚠️  This doesn\'t look like a Neon URL. It should contain ".neon.tech"');
}

if (!url.includes('sslmode=require')) {
  console.warn('⚠️  Missing ?sslmode=require — Neon requires SSL');
}

console.log('🔌 Testing connection to Neon...');
console.log(`   Host: ${new URL(url).host}`);

const client = new pg.Client({ connectionString: url });

try {
  await client.connect();
  console.log('✅ Connection successful!');
  
  const result = await client.query('SELECT version(), current_database()');
  console.log('');
  console.log('Database info:');
  console.log(`  Database: ${result.rows[0].current_database}`);
  console.log(`  Version:  ${result.rows[0].version.split(' ').slice(0, 2).join(' ')}`);
  
  // Check if tables exist
  const tables = await client.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    ORDER BY table_name
  `);
  
  if (tables.rows.length > 0) {
    console.log('');
    console.log(`⚠️  This database already has ${tables.rows.length} table(s):`);
    tables.rows.forEach((r) => console.log(`     • ${r.table_name}`));
    console.log('');
    console.log('   Running migrations will skip existing tables.');
    console.log('   To start fresh, drop all tables from the Neon console first.');
  } else {
    console.log('');
    console.log('✅ Database is empty and ready for migrations.');
  }
  
  await client.end();
  console.log('');
  console.log('You can now run the migration:');
  console.log(`  NEON_URL="${url}" ./scripts/migrate-to-neon.sh`);
  
} catch (err) {
  console.error('');
  console.error('❌ Connection failed:', err.message);
  console.error('');
  console.error('Common fixes:');
  console.error('  • Check username and password are correct');
  console.error('  • Add ?sslmode=require to the end of the URL');
  console.error('  • Verify your Neon project is not paused (free tier pauses after 5min)');
  console.error('  • Check your IP is allowed (Neon allows all IPs by default)');
  await client.end().catch(() => {});
  process.exit(1);
}
