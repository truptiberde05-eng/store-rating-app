// Run once:  npm run db:init   -> creates the 3 tables.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

(async () => {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('Tables are ready: users, stores, ratings');
  await pool.end();
})().catch((err) => {
  console.error('DB init failed:', err.message);
  process.exit(1);
});
