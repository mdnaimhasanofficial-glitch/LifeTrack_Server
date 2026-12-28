import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import routes from './routes/index.js';
import {
  authRateLimiter,
  generalApiRateLimiter,
} from './middlewares/rate-limit.middleware.js';
import { notFoundHandler } from './middlewares/not-found.middleware.js';
import { errorHandler } from './middlewares/error.middleware.js';
import { sendSuccess } from './utils/response.js';

const app = express();

// Hide the Express signature from responses.
app.disable('x-powered-by');

// CLIENT_URL may contain one or more comma-separated frontend origins.
const DEFAULT_CLIENT_ORIGINS = [
  'http://localhost:5173',
  'https://lifetrackclient.vercel.app',
];

const normalizeOrigin = (origin) => origin.trim().replace(/\/+$/, '');

const getAllowedOrigins = () => {
  const configuredOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  return configuredOrigins.length > 0 ? configuredOrigins : DEFAULT_CLIENT_ORIGINS;
};

const isOriginAllowed = (origin) => {
  if (!origin) {
    return true;
  }

  return getAllowedOrigins().includes(normalizeOrigin(origin));
};

// Security headers and cross-origin access for the configured frontend origins.
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      callback(null, isOriginAllowed(origin));
    },
  })
);

// Request logging. "combined" gives fuller logs in production.
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Parse JSON request bodies.
app.use(express.json());

// Simple API information response at the root URL.
app.get('/', (request, response) => {
  return sendSuccess(response, {
    message: 'LifeTrack API is running.',
    data: {
      name: 'LifeTrack API',
      version: '1.0.0',
      status: 'ok',
      apiBasePath: '/api',
      health: '/api/health',
    },
  });
});

// Apply the general rate limiter to every API route.
app.use('/api', generalApiRateLimiter);

// Apply the stricter limiter to all authentication routes.
app.use('/api/auth', authRateLimiter);

// Application routes.
app.use('/api', routes);

// Unknown routes and centralized errors must be registered last.
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
