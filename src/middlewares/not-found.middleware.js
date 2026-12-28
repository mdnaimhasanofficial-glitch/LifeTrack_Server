import { sendError } from '../utils/response.js';

/**
 * Runs when no route matched the incoming request.
 */
export const notFoundHandler = (request, response) => {
  return sendError(response, {
    statusCode: 404,
    message: `Route ${request.method} ${request.originalUrl} not found.`,
  });
};
