const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const { authenticate, authorize } = require('../middleware/auth');

const auth = require('../controllers/auth.controller');
const admin = require('../controllers/admin.controller');
const user = require('../controllers/user.controller');
const owner = require('../controllers/owner.controller');

const h = asyncHandler;

// ---------- Auth (public + any logged-in role) ----------
router.post('/auth/signup', h(auth.signup));
router.post('/auth/login', h(auth.login));
router.get('/auth/me', authenticate, h(auth.me));
router.patch('/auth/password', authenticate, h(auth.changePassword));

// ---------- Admin only ----------
const adminOnly = [authenticate, authorize('ADMIN')];
router.get('/admin/dashboard', adminOnly, h(admin.dashboard));
router.post('/admin/users', adminOnly, h(admin.createUser));
router.post('/admin/stores', adminOnly, h(admin.createStore));
router.get('/admin/users', adminOnly, h(admin.listUsers));
router.get('/admin/users/:id', adminOnly, h(admin.getUser));
router.get('/admin/stores', adminOnly, h(admin.listStores));

// ---------- Normal user only ----------
const userOnly = [authenticate, authorize('USER')];
router.get('/stores', userOnly, h(user.listStores));
router.post('/stores/:id/rating', userOnly, h(user.rateStore));

// ---------- Store owner only ----------
const ownerOnly = [authenticate, authorize('STORE_OWNER')];
router.get('/owner/dashboard', ownerOnly, h(owner.dashboard));

module.exports = router;
