const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { ROLES, validateUser, validateStore } = require('../utils/validators');
const { buildOrderBy, Where, like } = require('../utils/query');

// GET /api/admin/dashboard  -> 3 counts in ONE query
async function dashboard(req, res) {
  const { rows } = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM users)::int   AS total_users,
      (SELECT COUNT(*) FROM stores)::int  AS total_stores,
      (SELECT COUNT(*) FROM ratings)::int AS total_ratings
  `);
  res.json({
    totalUsers: rows[0].total_users,
    totalStores: rows[0].total_stores,
    totalRatings: rows[0].total_ratings,
  });
}

// POST /api/admin/users  -> admin can create ADMIN / USER / STORE_OWNER
async function createUser(req, res) {
  const { name, email, address, password, role } = req.body;
  const errors = validateUser({ name, email, address, password });
  if (!ROLES.includes(role)) errors.role = 'Role must be ADMIN, USER or STORE_OWNER';
  if (Object.keys(errors).length) {
    return res.status(400).json({ message: 'Please fix the errors', errors });
  }

  const hash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, email, address, role`,
    [name.trim(), email.trim().toLowerCase(), hash, address || null, role]
  );
  res.status(201).json({ message: 'User created', user: rows[0] });
}

// POST /api/admin/stores
async function createStore(req, res) {
  const { name, email, address, ownerId } = req.body;
  const errors = validateStore({ name, email, address });

  let owner = null;
  if (ownerId !== undefined && ownerId !== null && ownerId !== '') {
    const check = await pool.query('SELECT id, role FROM users WHERE id = $1', [Number(ownerId)]);
    owner = check.rows[0];
    if (!owner || owner.role !== 'STORE_OWNER') errors.ownerId = 'Owner must be an existing Store Owner user';
  }
  if (Object.keys(errors).length) {
    return res.status(400).json({ message: 'Please fix the errors', errors });
  }

  const { rows } = await pool.query(
    `INSERT INTO stores (name, email, address, owner_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, address, owner_id`,
    [name.trim(), email.trim().toLowerCase(), address || null, owner ? owner.id : null]
  );
  res.status(201).json({ message: 'Store created', store: rows[0] });
}

// GET /api/admin/users?name=&email=&address=&role=&sortBy=&order=
async function listUsers(req, res) {
  const { name, email, address, role, sortBy, order } = req.query;
  if (role && !ROLES.includes(role)) {
    return res.status(400).json({ message: 'Invalid role filter' });
  }

  const where = new Where();
  if (name) where.add('u.name ILIKE ?', like(name));
  if (email) where.add('u.email ILIKE ?', like(email));
  if (address) where.add('u.address ILIKE ?', like(address));
  if (role) where.add('u.role = ?', role);

  const orderBy = buildOrderBy(
    sortBy,
    order,
    { name: 'LOWER(u.name)', email: 'LOWER(u.email)', address: 'LOWER(u.address)', role: 'u.role', rating: 'rating' },
    'name'
  );

  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email, u.address, u.role,
            -- rating is only filled for Store Owners (average of their stores)
            (SELECT ROUND(AVG(r.rating), 1)::float
               FROM stores s JOIN ratings r ON r.store_id = s.id
              WHERE s.owner_id = u.id) AS rating
       FROM users u
       ${where.sql()}
      ORDER BY ${orderBy}, u.id`,
    where.params
  );
  res.json({ users: rows });
}

// GET /api/admin/stores?name=&email=&address=&sortBy=&order=
async function listStores(req, res) {
  const { name, email, address, sortBy, order } = req.query;

  const where = new Where();
  if (name) where.add('s.name ILIKE ?', like(name));
  if (email) where.add('s.email ILIKE ?', like(email));
  if (address) where.add('s.address ILIKE ?', like(address));

  const orderBy = buildOrderBy(
    sortBy,
    order,
    { name: 'LOWER(s.name)', email: 'LOWER(s.email)', address: 'LOWER(s.address)', rating: 'rating' },
    'name'
  );

  const { rows } = await pool.query(
    `SELECT s.id, s.name, s.email, s.address,
            ROUND(AVG(r.rating), 1)::float AS rating,
            COUNT(r.id)::int AS rating_count
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       ${where.sql()}
      GROUP BY s.id
      ORDER BY ${orderBy}, s.id`,
    where.params
  );
  res.json({ stores: rows });
}

// GET /api/admin/users/:id
async function getUser(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ message: 'Invalid user id' });

  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email, u.address, u.role, u.created_at,
            (SELECT ROUND(AVG(r.rating), 1)::float
               FROM stores s JOIN ratings r ON r.store_id = s.id
              WHERE s.owner_id = u.id) AS rating
       FROM users u WHERE u.id = $1`,
    [id]
  );
  const user = rows[0];
  if (!user) return res.status(404).json({ message: 'User not found' });

  // For store owners also send the stores they own
  if (user.role === 'STORE_OWNER') {
    const stores = await pool.query(
      `SELECT s.id, s.name, ROUND(AVG(r.rating), 1)::float AS rating, COUNT(r.id)::int AS rating_count
         FROM stores s LEFT JOIN ratings r ON r.store_id = s.id
        WHERE s.owner_id = $1 GROUP BY s.id ORDER BY s.name`,
      [id]
    );
    user.stores = stores.rows;
  } else {
    delete user.rating; // not relevant for admin / normal users
  }
  res.json({ user });
}

module.exports = { dashboard, createUser, createStore, listUsers, listStores, getUser };
