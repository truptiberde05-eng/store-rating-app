// Run:  npm run db:seed   (safe to run again - skips existing emails)
require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { validateUser } = require('../utils/validators');

const users = [
  { name: 'System Administrator Account', email: 'admin@storerating.com', password: 'Admin@123', role: 'ADMIN', address: 'Head Office, Baner, Pune' },
  { name: 'Rahul Sharma Store Owner', email: 'owner1@storerating.com', password: 'Owner@123', role: 'STORE_OWNER', address: 'Baner, Pune' },
  { name: 'Priya Kulkarni Store Owner', email: 'owner2@storerating.com', password: 'Owner@123', role: 'STORE_OWNER', address: 'Kothrud, Pune' },
  { name: 'Aarav Deshmukh Normal User', email: 'user1@storerating.com', password: 'User@123', role: 'USER', address: 'Wakad, Pune' },
  { name: 'Sneha Patil Regular Customer', email: 'user2@storerating.com', password: 'User@123', role: 'USER', address: 'Hinjewadi, Pune' },
  { name: 'Rohan Joshi Regular Customer', email: 'user3@storerating.com', password: 'User@123', role: 'USER', address: 'Aundh, Pune' },
];

const stores = [
  { name: 'Pune Coffee House', email: 'coffee@storerating.com', address: 'Baner Road, Pune', owner: 'owner1@storerating.com' },
  { name: 'Baner Book Corner', email: 'books@storerating.com', address: 'Pashan Link Road, Baner, Pune', owner: 'owner2@storerating.com' },
  { name: 'Fresh Mart Grocery', email: 'grocery@storerating.com', address: 'Aundh, Pune', owner: 'owner1@storerating.com' },
];

const ratings = [
  ['user1@storerating.com', 'coffee@storerating.com', 5],
  ['user2@storerating.com', 'coffee@storerating.com', 4],
  ['user3@storerating.com', 'coffee@storerating.com', 3],
  ['user1@storerating.com', 'books@storerating.com', 4],
  ['user2@storerating.com', 'books@storerating.com', 5],
];

(async () => {
  for (const u of users) {
    const errors = validateUser(u);
    if (Object.keys(errors).length) throw new Error(`Seed user ${u.email} is invalid: ${JSON.stringify(errors)}`);
    const hash = await bcrypt.hash(u.password, 10);
    await pool.query(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
      [u.name, u.email, hash, u.address, u.role]
    );
  }

  for (const s of stores) {
    await pool.query(
      `INSERT INTO stores (name, email, address, owner_id)
       VALUES ($1, $2, $3, (SELECT id FROM users WHERE email = $4)) ON CONFLICT DO NOTHING`,
      [s.name, s.email, s.address, s.owner]
    );
  }

  for (const [userEmail, storeEmail, rating] of ratings) {
    await pool.query(
      `INSERT INTO ratings (user_id, store_id, rating)
       VALUES ((SELECT id FROM users WHERE email = $1), (SELECT id FROM stores WHERE email = $2), $3)
       ON CONFLICT (user_id, store_id) DO NOTHING`,
      [userEmail, storeEmail, rating]
    );
  }

  console.log('Seed done. Login accounts:');
  console.log('  Admin       admin@storerating.com   / Admin@123');
  console.log('  Store owner owner1@storerating.com  / Owner@123');
  console.log('  Normal user user1@storerating.com   / User@123');
  await pool.end();
})().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
