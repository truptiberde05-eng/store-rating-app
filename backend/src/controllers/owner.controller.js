const pool = require('../config/db');
const { buildOrderBy } = require('../utils/query');

// GET /api/owner/dashboard?sortBy=&order=
// Shows ONLY the stores owned by the logged-in store owner
async function dashboard(req, res) {
  const { sortBy, order } = req.query;

  const stores = await pool.query(
    `SELECT s.id, s.name, s.email, s.address,
            ROUND(AVG(r.rating), 1)::float AS average_rating,
            COUNT(r.id)::int AS rating_count
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
      WHERE s.owner_id = $1
      GROUP BY s.id
      ORDER BY s.name`,
    [req.user.id]
  );

  const orderBy = buildOrderBy(
    sortBy,
    order,
    { name: 'LOWER(u.name)', email: 'LOWER(u.email)', rating: 'r.rating', date: 'r.updated_at', store: 'LOWER(s.name)' },
    'date'
  );

  const raters = await pool.query(
    `SELECT r.id, s.id AS store_id, s.name AS store_name,
            u.id AS user_id, u.name, u.email, u.address,
            r.rating, r.updated_at AS date
       FROM ratings r
       JOIN stores s ON s.id = r.store_id
       JOIN users  u ON u.id = r.user_id
      WHERE s.owner_id = $1
      ORDER BY ${orderBy}, r.id`,
    [req.user.id]
  );

  res.json({ stores: stores.rows, raters: raters.rows });
}

module.exports = { dashboard };
