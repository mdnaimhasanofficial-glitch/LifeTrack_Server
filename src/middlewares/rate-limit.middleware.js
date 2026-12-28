import { rateLimit } from 'express-rate-limit';
import { sendError } from '../utils/response.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

/**
 * Reusable rate limiter factory.
 * Every limiter uses the same headers and the same JSON error format.
 */
export const createRateLimiter = ({ windowMs, limit, message }) => {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (request, response) => {
      return sendError(response, {
        statusCode: 429,
        message,
      });
    },
  });
};

/**
 * General limiter for all /api routes.
 * 500 requests per 15 minutes is generous for local development.
 */
export const generalApiRateLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 500,
  message: 'Too many requests from this IP. Please try again in 15 minutes.',
});

/**
 * Stricter limiter for authentication routes.
 * Mounted on /api/auth in app.js so login, registration, session checks,
 * and logout share the same limit.
 */
export const authRateLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 20,
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});
