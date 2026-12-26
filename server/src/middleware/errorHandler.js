/**
 * Centralized Error Handler Middleware
 * Formats all errors in consistent API envelope: { success, message, code }
 * Financial calculation errors are caught explicitly and never return raw exceptions
 */
const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${err.name}: ${err.message}`, err.stack);

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: `Validation failed: ${messages.join('; ')}`,
      code: 'VALIDATION_ERROR',
      errors: messages,
    });
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({
      success: false,
      message: `${field} already exists.`,
      code: 'DUPLICATE_KEY_ERROR',
    });
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ID format for field: ${err.path}`,
      code: 'INVALID_ID_FORMAT',
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, message: 'Invalid token.', code: 'AUTH_INVALID_TOKEN' });
  }

  // Multer file errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'File size exceeds the 5MB limit.',
      code: 'FILE_TOO_LARGE',
    });
  }

  // Custom app errors
  if (err.isOperational) {
    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message,
      code: err.code || 'APP_ERROR',
    });
  }

  // Fallback — don't leak stack trace in production
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'Internal server error.' : err.message,
    code: 'INTERNAL_SERVER_ERROR',
  });
};

/**
 * Helper to create operational errors with status codes and error codes
 */
class AppError extends Error {
  constructor(message, statusCode, code) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

module.exports = errorHandler;
module.exports.AppError = AppError;
