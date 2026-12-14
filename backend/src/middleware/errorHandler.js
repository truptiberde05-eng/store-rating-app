function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Central place for unexpected errors
function errorHandler(err, req, res, next) {
  // PostgreSQL error 23505 = unique constraint broken (duplicate email)
  if (err.code === '23505') {
    return res.status(409).json({ message: 'This email already exists' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON body' });
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
}

module.exports = { notFound, errorHandler };
