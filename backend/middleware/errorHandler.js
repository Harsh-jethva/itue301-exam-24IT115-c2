function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

function errorHandler(err, req, res, next) {
  // Mongoose ValidationError -> 400
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages.join('; '),
      errors: messages,
    });
  }

  // Mongoose duplicate key error -> 409
  if (err.code === 11000) {
    const duplicateField = err.keyValue ? Object.keys(err.keyValue)[0] : 'field';
    const message =
      duplicateField === 'email'
        ? 'Email is already registered'
        : `Duplicate value for ${duplicateField}`;
    return res.status(409).json({
      success: false,
      message,
    });
  }

  // Mongoose invalid ObjectId -> 400
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || 'ID'} format`,
    });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode === 500) {
    console.error('[ERROR 500]', err.message);
  }
  const message = statusCode === 500 ? 'Internal server error' : err.message;

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
