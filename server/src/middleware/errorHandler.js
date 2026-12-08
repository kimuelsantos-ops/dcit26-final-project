// 404 for unknown API routes
function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Central error handler. Never exposes stack traces or DB credentials.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Mongoose validation error -> 400
  if (err.name === 'ValidationError') {
    const errors = {};
    for (const [field, detail] of Object.entries(err.errors)) {
      errors[field] = detail.message;
    }
    return res.status(400).json({ message: 'Validation failed', errors });
  }

  // Invalid ObjectId / wrong type -> 400
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid value for ${err.path}` });
  }

  // Duplicate key (e.g. duplicate category name, email, or username)
  if (err.code === 11000) {
    if (err.keyPattern && err.keyPattern.email) {
      return res.status(409).json({ message: 'An account with this email already exists', errors: { email: 'Email is already registered' } });
    }
    if (err.keyPattern && err.keyPattern.username) {
      return res.status(409).json({ message: 'That username is already taken', errors: { username: 'Username is already taken' } });
    }
    return res.status(400).json({ message: 'That value already exists', errors: { name: 'Name already exists' } });
  }

  // Malformed JSON body -> 400
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON in request body' });
  }

  // Unexpected: log on the server only, send a generic message to the client
  console.error('Unexpected error:', err.message);
  res.status(500).json({ message: 'Something went wrong on the server' });
}

module.exports = { notFound, errorHandler };
