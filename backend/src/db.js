// Database connection (PostgreSQL). Settings come from environment variables set in docker-compose.yml.
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: 5432,
  user: process.env.DB_USER || 'fixit',
  password: process.env.DB_PASSWORD || 'fixit_dev_pw',
  database: process.env.DB_NAME || 'fixit',
});

// The database may need a few seconds to start, so we retry before giving up.
async function waitForDb(retries = 30, delayMs = 2000) {
  for (let i = 1; i <= retries; i++) {
    try {
      await pool.query('SELECT 1');
      console.log('Database ready');
      return;
    } catch (err) {
      console.log(`Waiting for database (${i}/${retries})...`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error('Database not reachable');
}

module.exports = { query: (text, params) => pool.query(text, params), waitForDb };
