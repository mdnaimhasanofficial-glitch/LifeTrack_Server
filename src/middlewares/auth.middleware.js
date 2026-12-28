import jwt from 'jsonwebtoken';
import User from '../modules/user/model.js';
import { AppError } from '../utils/app-error.js';
import { isAccountActive, normalizeRole } from '../utils/roles.js';

/**
 * Require a valid "Authorization: Bearer <token>" header.
 * Attaches the current user document (without password) to request.user.
 */
export const authenticate = async (request, response, next) => {
  try {
    const authHeader = request.headers.authorization || '';
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new AppError('Authentication required. Please log in.', 401);
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new AppError('Authentication service is not configured.', 500);
    }

    let decoded;

    try {
      decoded = jwt.verify(token, secret);
    } catch (error) {
      // The global error handler converts JWT errors into clear 401 responses.
      return next(error);
    }

    if (!decoded.userId) {
      throw new AppError('Invalid authentication token.', 401);
    }

    const user = await User.findById(decoded.userId);

    if (!user) {
      throw new AppError('User account no longer exists.', 401);
    }

    if (!isAccountActive(user)) {
      throw new AppError(
        'Your account has been deactivated. Please contact an administrator.',
        403
      );
    }

    request.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

// Backwards-compatible alias used by the existing Phase 1 routes.
export const protect = authenticate;

/**
 * Allow only the listed roles. Must run after authenticate.
 */
export const authorize = (...allowedRoles) => {
  const normalizedAllowedRoles = allowedRoles.map((role) => normalizeRole(role));

  return (request, response, next) => {
    if (!request.user) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    const role = normalizeRole(request.user);

    if (!normalizedAllowedRoles.includes(role)) {
      return next(
        new AppError('You do not have permission to access this resource.', 403)
      );
    }

    return next();
  };
};
