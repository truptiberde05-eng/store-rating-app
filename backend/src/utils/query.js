// Helpers for safe sorting and filtering.

// SECURITY: never put req.query.sortBy straight into SQL (SQL injection).
// We only allow column names that appear in the `allowed` map.
function buildOrderBy(sortBy, order, allowed, fallbackKey) {
  const column = allowed[sortBy] || allowed[fallbackKey];
  const direction = String(order).toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  return `${column} ${direction} NULLS LAST`;
}

// Collects WHERE conditions with $1, $2 ... placeholders (safe from SQL injection).
class Where {
  constructor(startAt = 0) {
    this.params = new Array(startAt).fill(null);
    this.parts = [];
  }
  // Example: where.add('u.name ILIKE ?', '%raj%')
  add(sqlWithQuestionMark, value) {
    this.params.push(value);
    this.parts.push(sqlWithQuestionMark.replace('?', `$${this.params.length}`));
  }
  sql() {
    return this.parts.length ? `WHERE ${this.parts.join(' AND ')}` : '';
  }
}

const like = (text) => `%${String(text).trim()}%`;

module.exports = { buildOrderBy, Where, like };
