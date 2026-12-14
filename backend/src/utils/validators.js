// All form rules live here, so every controller uses the same rules.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// 8-16 chars, at least one uppercase letter and one special character
const PASSWORD_RE = /^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,16}$/;

const ROLES = ['ADMIN', 'USER', 'STORE_OWNER'];

function checkName(name) {
  const v = typeof name === 'string' ? name.trim() : '';
  if (v.length < 20 || v.length > 60) return 'Name must be 20 to 60 characters';
  return null;
}

function checkEmail(email) {
  const v = typeof email === 'string' ? email.trim() : '';
  if (!v || v.length > 255 || !EMAIL_RE.test(v)) return 'Enter a valid email address';
  return null;
}

function checkPassword(password) {
  if (typeof password !== 'string' || !PASSWORD_RE.test(password)) {
    return 'Password must be 8-16 characters with at least one uppercase letter and one special character';
  }
  return null;
}

function checkAddress(address) {
  if (address === undefined || address === null || address === '') return null; // optional
  if (typeof address !== 'string' || address.length > 400) return 'Address must be at most 400 characters';
  return null;
}

// Returns an object like { name: '...', email: '...' }  (empty object = all good)
function validateUser({ name, email, address, password }, { needPassword = true } = {}) {
  const errors = {};
  const n = checkName(name);
  if (n) errors.name = n;
  const e = checkEmail(email);
  if (e) errors.email = e;
  const a = checkAddress(address);
  if (a) errors.address = a;
  if (needPassword) {
    const p = checkPassword(password);
    if (p) errors.password = p;
  }
  return errors;
}

// Store name has no 20-60 rule in the task, so we only require 1-100 characters.
function validateStore({ name, email, address }) {
  const errors = {};
  const v = typeof name === 'string' ? name.trim() : '';
  if (v.length < 1 || v.length > 100) errors.name = 'Store name must be 1 to 100 characters';
  const e = checkEmail(email);
  if (e) errors.email = e;
  const a = checkAddress(address);
  if (a) errors.address = a;
  return errors;
}

module.exports = { ROLES, checkPassword, validateUser, validateStore };
