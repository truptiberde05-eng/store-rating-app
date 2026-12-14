const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { validateUser, checkPassword } = require('../utils/validators');

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, address: u.address, role: u.role });

// POST /api/auth/signup  -> only creates NORMAL users (role is forced to USER)
async function signup(req, res) {
  const { name, email, address, password } = req.body;
  const errors = validateUser({ name, email, address, password });
  if (Object.keys(errors).length) {
    return res.status(400).json({ message: 'Please fix the errors', errors });
  }

  const hash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, 'USER') RETURNING *`,
    [name.trim(), email.trim().toLowerCase(), hash, address || null]
  );
  res.status(201).json({ message: 'Signup successful. Please log in.', user: publicUser(rows[0]) });
}

// POST /api/auth/login  -> same login for every role
async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const { rows } = await pool.query('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email.trim()]);
  const user = rows[0];
  // same message for "no such email" and "wrong password" (do not leak which one)
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
  res.json({ token, user: publicUser(user) });
}

// GET /api/auth/me
async function me(req, res) {
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
  if (!rows[0]) return res.status(404).json({ message: 'User not found' });
  res.json({ user: publicUser(rows[0]) });
}

// PATCH /api/auth/password  (any logged-in role)
async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword) {
    return res.status(400).json({ message: 'Current password is required', errors: { currentPassword: 'Required' } });
  }
  const problem = checkPassword(newPassword);
  if (problem) return res.status(400).json({ message: problem, errors: { newPassword: problem } });

  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(currentPassword, user.password_hash))) {
    return res.status(400).json({ message: 'Current password is wrong', errors: { currentPassword: 'Wrong password' } });
  }

  const hash = await bcrypt.hash(newPassword, 10);
  await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.user.id]);
  res.json({ message: 'Password updated successfully' });
}

module.exports = { signup, login, me, changePassword };
