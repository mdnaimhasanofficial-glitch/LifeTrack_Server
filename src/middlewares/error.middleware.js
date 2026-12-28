import mongoose from 'mongoose';
import { sendError } from '../utils/response.js';

/**
 * Central error handler.
 * Converts known error types into consistent JSON responses and hides
 * internal error details from clients for unexpected server errors.
 */
export const errorHandler = (error, request, response, next) => {
  if (response.headersSent) {
    return next(error);
  }

  // Mongoose schema validation failed.
  if (error instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(error.errors).map((validationError) => ({
      field: validationError.path,
      message: validationError.message,
    }));

    return sendError(response, {
      statusCode: 400,
      message: 'Validation failed.',
      errors,
    });
  }

  // MongoDB unique index violation, e.g. a duplicate email.
  if (error.code === 11000) {
    const fields = Object.keys(error.keyValue ?? error.keyPattern ?? {});
    const message =
      fields.length > 0
        ? `Duplicate value for: ${fields.join(', ')}.`
        : 'A record with this value already exists.';

    return sendError(response, {
      statusCode: 409,
      message,
    });
  }

  // Invalid MongoDB ObjectId or a value that cannot be cast to the schema type.
  if (error instanceof mongoose.Error.CastError) {
    const field = error.path || 'value';
    const message =
      error.kind === 'ObjectId'
        ? `Invalid ID for field "${field}".`
        : `Invalid value for field "${field}".`;

    return sendError(response, {
      statusCode: 400,
      message,
    });
  }

  // JWT errors are included for the future authentication module.
  if (error.name === 'JsonWebTokenError') {
    return sendError(response, {
      statusCode: 401,
      message: 'Invalid authentication token.',
    });
  }

  if (error.name === 'TokenExpiredError') {
    return sendError(response, {
      statusCode: 401,
      message: 'Authentication token has expired. Please log in again.',
    });
  }

  if (error.name === 'NotBeforeError') {
    return sendError(response, {
      statusCode: 401,
      message: 'Authentication token is not active yet.',
    });
  }

  // Malformed JSON sent to express.json().
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return sendError(response, {
      statusCode: 400,
      message: 'Invalid JSON in request body.',
    });
  }

  // Multer file upload errors.
  if (error.name === 'MulterError') {
    let message = 'File upload failed.';

    if (error.code === 'LIMIT_FILE_SIZE') {
      message = 'Image must be 5 MB or smaller.';
    } else if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected file field. Use the "image" field.';
    }

    return sendError(response, { statusCode: 400, message });
  }

  // Other expected client errors, such as validation or payload limits.
  const statusCode = error.statusCode || error.status || 500;

  if (statusCode >= 400 && statusCode < 500) {
    return sendError(response, {
      statusCode,
      message: error.message || 'Bad request.',
      errors: error.errors ?? null,
    });
  }

  // Unexpected server error: log it on the server, but do not leak details.
  console.error(`Unhandled error on ${request.method} ${request.originalUrl}:`, error);

  return sendError(response, {
    statusCode: 500,
    message: 'Internal server error. Please try again later.',
  });
};
