// Quick automatic check of every feature.
// 1) start the API (npm run dev)   2) run:  npm run test:smoke
// Needs the seed data (npm run db:seed). Uses Node 18+ built-in fetch.
const BASE = process.env.API_URL || 'http://localhost:5000/api';
let passed = 0;
let failed = 0;

async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* no body */ }
  return { status: res.status, data };
}

function check(name, condition, extra = '') {
  if (condition) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name} ${extra}`); }
}

(async () => {
  const stamp = Date.now();
  console.log('\n-- Auth & validation');
  let r = await call('POST', '/auth/signup', { body: { name: 'Short', email: 'bad', address: 'x', password: 'weak' } });
  check('signup rejects bad name/email/password', r.status === 400 && r.data.errors.name && r.data.errors.email && r.data.errors.password);

  const newUser = {
    name: 'Smoke Test Normal User Account',
    email: `smoke${stamp}@test.com`,
    address: 'Pune',
    password: 'Smoke@1234',
  };
  r = await call('POST', '/auth/signup', { body: newUser });
  check('signup creates a normal user', r.status === 201 && r.data.user.role === 'USER');
  r = await call('POST', '/auth/signup', { body: newUser });
  check('duplicate email gives 409', r.status === 409);

  r = await call('POST', '/auth/login', { body: { email: 'admin@storerating.com', password: 'wrong' } });
  check('wrong password gives 401', r.status === 401);

  r = await call('POST', '/auth/login', { body: { email: 'admin@storerating.com', password: 'Admin@123' } });
  const admin = r.data.token;
  check('admin login returns token + role', r.status === 200 && r.data.user.role === 'ADMIN' && !!admin);
  check('password hash is never returned', !JSON.stringify(r.data).includes('password'));

  r = await call('POST', '/auth/login', { body: { email: newUser.email, password: newUser.password } });
  const user = r.data.token;
  r = await call('POST', '/auth/login', { body: { email: 'owner1@storerating.com', password: 'Owner@123' } });
  const owner = r.data.token;

  console.log('\n-- Role protection');
  r = await call('GET', '/admin/dashboard');
  check('no token gives 401', r.status === 401);
  r = await call('GET', '/admin/dashboard', { token: user });
  check('normal user blocked from admin (403)', r.status === 403);
  r = await call('GET', '/owner/dashboard', { token: user });
  check('normal user blocked from owner dashboard (403)', r.status === 403);
  r = await call('GET', '/stores', { token: owner });
  check('store owner blocked from user store list (403)', r.status === 403);

  console.log('\n-- Admin');
  r = await call('GET', '/admin/dashboard', { token: admin });
  check('dashboard has 3 counts', r.status === 200 && r.data.totalUsers >= 6 && r.data.totalStores >= 3 && r.data.totalRatings >= 5);

  r = await call('POST', '/admin/users', { token: admin, body: { name: 'Created By Admin Store Owner', email: `own${stamp}@test.com`, address: 'Pune', password: 'Owner@1234', role: 'STORE_OWNER' } });
  const newOwnerId = r.data.user && r.data.user.id;
  check('admin creates store owner', r.status === 201 && r.data.user.role === 'STORE_OWNER');
  r = await call('POST', '/admin/users', { token: admin, body: { name: 'Created By Admin Another Admin', email: `adm${stamp}@test.com`, address: 'Pune', password: 'Admin@1234', role: 'ADMIN' } });
  check('admin creates another admin', r.status === 201 && r.data.user.role === 'ADMIN');
  r = await call('POST', '/admin/users', { token: admin, body: { name: 'Created By Admin Bad Role Test', email: `bad${stamp}@test.com`, address: 'Pune', password: 'Owner@1234', role: 'BOSS' } });
  check('admin create user rejects bad role', r.status === 400 && r.data.errors.role);

  r = await call('POST', '/admin/stores', { token: admin, body: { name: 'Smoke Test Store', email: `store${stamp}@test.com`, address: 'Pune', ownerId: newOwnerId } });
  const storeId = r.data.store && r.data.store.id;
  check('admin creates store with owner', r.status === 201);
  r = await call('POST', '/admin/stores', { token: admin, body: { name: 'Bad Owner Store', email: `s2${stamp}@test.com`, address: 'Pune', ownerId: 1 } });
  check('store owner must have STORE_OWNER role', r.status === 400 && r.data.errors.ownerId);

  r = await call('GET', '/admin/users?role=STORE_OWNER&sortBy=name&order=desc', { token: admin });
  check('filter users by role', r.status === 200 && r.data.users.length >= 3 && r.data.users.every((u) => u.role === 'STORE_OWNER'));
  const names = r.data.users.map((u) => u.name.toLowerCase());
  check('sort users by name DESC', names.join() === [...names].sort().reverse().join());
  r = await call('GET', '/admin/users?name=rahul', { token: admin });
  check('filter users by name (case-insensitive)', r.data.users.length === 1);
  r = await call('GET', "/admin/users?sortBy=name;DROP TABLE users;--&order=asc", { token: admin });
  check('sort injection is ignored safely', r.status === 200);
  r = await call('GET', '/admin/stores?sortBy=rating&order=desc', { token: admin });
  check('admin store list has rating, sorted', r.status === 200 && r.data.stores[0].rating !== null);
  r = await call('GET', '/admin/stores?address=baner', { token: admin });
  check('filter stores by address', r.data.stores.length >= 1);

  const ownerRow = (await call('GET', '/admin/users?email=owner1@', { token: admin })).data.users[0];
  r = await call('GET', `/admin/users/${ownerRow.id}`, { token: admin });
  check('owner details include rating', r.status === 200 && r.data.user.rating !== undefined && r.data.user.stores.length === 2);
  r = await call('GET', '/admin/users/999999', { token: admin });
  check('unknown user gives 404', r.status === 404);

  console.log('\n-- Normal user');
  r = await call('GET', '/stores?search=coffee', { token: user });
  check('search stores by name', r.status === 200 && r.data.stores.length === 1 && r.data.stores[0].my_rating === null);
  r = await call('GET', '/stores?search=pashan', { token: user });
  check('search stores by address', r.data.stores.length === 1);

  r = await call('POST', `/stores/${storeId}/rating`, { token: user, body: { rating: 6 } });
  check('rating 6 rejected', r.status === 400);
  r = await call('POST', `/stores/${storeId}/rating`, { token: user, body: { rating: 0 } });
  check('rating 0 rejected', r.status === 400);
  r = await call('POST', `/stores/${storeId}/rating`, { token: user, body: { rating: 4 } });
  check('first rating = 201 submitted', r.status === 201 && r.data.myRating === 4 && r.data.overallRating === 4);
  r = await call('POST', `/stores/${storeId}/rating`, { token: user, body: { rating: 2 } });
  check('second rating = 200 updated (not duplicated)', r.status === 200 && r.data.message === 'Rating updated' && r.data.ratingCount === 1 && r.data.overallRating === 2);
  r = await call('POST', '/stores/999999/rating', { token: user, body: { rating: 3 } });
  check('rating unknown store gives 404', r.status === 404);
  r = await call('GET', '/stores?search=smoke&sortBy=my_rating&order=desc', { token: user });
  check('list shows my rating', r.data.stores[0].my_rating === 2 && r.data.stores[0].overall_rating === 2);

  r = await call('PATCH', '/auth/password', { token: user, body: { currentPassword: 'Wrong@123', newPassword: 'Newpass@123' } });
  check('change password: wrong current rejected', r.status === 400);
  r = await call('PATCH', '/auth/password', { token: user, body: { currentPassword: newUser.password, newPassword: 'weakpass' } });
  check('change password: weak new rejected', r.status === 400);
  r = await call('PATCH', '/auth/password', { token: user, body: { currentPassword: newUser.password, newPassword: 'Newpass@123' } });
  check('change password works', r.status === 200);
  r = await call('POST', '/auth/login', { body: { email: newUser.email, password: 'Newpass@123' } });
  check('login with new password', r.status === 200);

  console.log('\n-- Store owner');
  r = await call('GET', '/owner/dashboard', { token: owner });
  check('owner sees own 2 stores only', r.status === 200 && r.data.stores.length === 2);
  const coffee = r.data.stores.find((s) => s.name === 'Pune Coffee House');
  check('owner average rating = 4 (5,4,3)', coffee && coffee.average_rating === 4 && coffee.rating_count === 3);
  check('owner sees list of raters', r.data.raters.length === 3 && r.data.raters.every((x) => x.name && x.rating));
  r = await call('GET', '/owner/dashboard?sortBy=rating&order=desc', { token: owner });
  check('raters sortable by rating', r.data.raters[0].rating >= r.data.raters[1].rating);

  r = await call('GET', '/admin/dashboard', { token: admin });
  check('dashboard counts include new data', r.data.totalUsers >= 9 && r.data.totalRatings >= 6);

  console.log(`\nResult: ${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
})();
