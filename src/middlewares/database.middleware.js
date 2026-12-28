import { connectDatabase } from '../config/db.js';
import { sendError } from '../utils/response.js';

/**
 * Ensure MongoDB is connected before a data route runs.
 * connectDatabase() reuses the cached connection, so this is inexpensive after
 * the first request and works for both Vercel serverless functions and the
 * local long-running server.
 */
export const ensureDatabaseConnection = async (request, response, next) => {
  try {
    await connectDatabase();
    return next();
  } catch (error) {
    // The underlying error is logged in config/db.js; never expose connection
    // details or credentials to the client.
    return sendError(response, {
      statusCode: 503,
      message: 'Database service is unavailable. Please try again later.',
    });
  }
};
