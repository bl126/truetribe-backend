require('dotenv').config();
const { Client } = require('pg');

console.log('Testing database connection...');

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

client.connect()
  .then(() => {
    console.log('✅ SUCCESS: Connected to database!');
    return client.query('SELECT NOW() as current_time');
  })
  .then(result => {
    console.log('✅ Database time:', result.rows[0].current_time);
    client.end();
  })
  .catch(err => {
    console.log('❌ ERROR:', err.message);
    client.end();
  });