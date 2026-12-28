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

const app = express();

// Hide the Express signature from responses.
app.disable('x-powered-by');

const clientUrl = process.env.CLIENT_URL || 'https://lifetrackclient.vercel.app';

// Security headers and cross-origin access for the configured frontend only.
app.use(helmet());
app.use(cors({ origin: clientUrl }));

// Request logging. "combined" gives fuller logs in production.
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Parse JSON request bodies.
app.use(express.json());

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
