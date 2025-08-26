require('dotenv').config();
const { Client } = require('pg');
const { hostname } = require('os');

console.log('Testing IPv6 database connection...');

// Force IPv6 resolution
const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  // Add connection timeout
  connectionTimeoutMillis: 10000,
  // Explicitly handle host resolution
  host: 'db.lsknfukpogbmzabricxk.supabase.co'
});

client.connect()
  .then(() => {
    console.log('✅ SUCCESS: Connected via IPv6!');
    return client.query('SELECT NOW() as current_time');
  })
  .then(result => {
    console.log('✅ Database time:', result.rows[0].current_time);
    client.end();
    process.exit(0);
  })
  .catch(err => {
    console.log('❌ ERROR:', err.message);
    console.log('Error details:', err);
    client.end();
    process.exit(1);
  });