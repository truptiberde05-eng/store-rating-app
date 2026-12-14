const pool = require('../config/db');
const { buildOrderBy, Where, like } = require('../utils/query');

// GET /api/stores?search=&sortBy=&order=
// Every store with: overall rating + THIS user's own rating
async function listStores(req, res) {
  const { search, sortBy, order } = req.query;

  const where = new Where(1); // $1 is reserved for the logged-in user's id
  if (search) {
    where.params.push(like(search));
    const p = `$${where.params.length}`;
    where.parts.push(`(s.name ILIKE ${p} OR s.address ILIKE ${p})`);
  }
  where.params[0] = req.user.id;

  const orderBy = buildOrderBy(
    sortBy,
    order,
    {
      name: 'LOWER(s.name)',
      address: 'LOWER(s.address)',
      overall_rating: 'overall_rating',
      my_rating: 'my_rating',
    },
    'name'
  );

  const { rows } = await pool.query(
    `SELECT s.id, s.name, s.address,
            ROUND(AVG(r.rating), 1)::float AS overall_rating,
            COUNT(r.id)::int AS rating_count,
            (SELECT rt.rating FROM ratings rt
              WHERE rt.store_id = s.id AND rt.user_id = $1) AS my_rating
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       ${where.sql()}
      GROUP BY s.id
      ORDER BY ${orderBy}, s.id`,
    where.params
  );
  res.json({ stores: rows });
}

// POST /api/stores/:id/rating   body: { rating: 1..5 }
// Same endpoint submits the first rating AND modifies it later (upsert)
async function rateStore(req, res) {
  const storeId = Number(req.params.id);
  const rating = Number(req.body.rating);

  if (!Number.isInteger(storeId)) return res.status(400).json({ message: 'Invalid store id' });
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Rating must be a whole number from 1 to 5', errors: { rating: 'Pick 1 to 5' } });
  }

  const store = await pool.query('SELECT id FROM stores WHERE id = $1', [storeId]);
  if (!store.rows[0]) return res.status(404).json({ message: 'Store not found' });

  const existing = await pool.query('SELECT id FROM ratings WHERE user_id = $1 AND store_id = $2', [
    req.user.id,
    storeId,
  ]);

  // INSERT, but if (user_id, store_id) already exists -> UPDATE instead
  await pool.query(
    `INSERT INTO ratings (user_id, store_id, rating)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, store_id)
     DO UPDATE SET rating = EXCLUDED.rating, updated_at = now()`,
    [req.user.id, storeId, rating]
  );

  const summary = await pool.query(
    `SELECT ROUND(AVG(rating), 1)::float AS overall_rating, COUNT(*)::int AS rating_count
       FROM ratings WHERE store_id = $1`,
    [storeId]
  );

  res.status(existing.rows[0] ? 200 : 201).json({
    message: existing.rows[0] ? 'Rating updated' : 'Rating submitted',
    myRating: rating,
    overallRating: summary.rows[0].overall_rating,
    ratingCount: summary.rows[0].rating_count,
  });
}

module.exports = { listStores, rateStore };
