import { AppError } from '../../utils/app-error.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeEmail = (email) => {
  if (typeof email !== 'string' || !email.trim()) {
    throw new AppError('Email is required.', 400);
  }

  const normalized = email.trim().toLowerCase();

  if (!EMAIL_PATTERN.test(normalized)) {
    throw new AppError('Please provide a valid email address.', 400);
  }

  return normalized;
};

export const validateRegisterInput = (body = {}) => {
  if (typeof body.name !== 'string' || !body.name.trim()) {
    throw new AppError('Name is required.', 400);
  }

  const name = body.name.trim();

  if (name.length < 2 || name.length > 60) {
    throw new AppError('Name must be between 2 and 60 characters long.', 400);
  }

  const email = normalizeEmail(body.email);

  if (typeof body.password !== 'string' || body.password.length === 0) {
    throw new AppError('Password is required.', 400);
  }

  if (body.password.length < 8) {
    throw new AppError('Password must be at least 8 characters long.', 400);
  }

  if (body.password.length > 72) {
    throw new AppError('Password must be at most 72 characters long.', 400);
  }

  return { name, email, password: body.password };
};

export const validateLoginInput = (body = {}) => {
  const email = normalizeEmail(body.email);

  if (typeof body.password !== 'string' || body.password.length === 0) {
    throw new AppError('Password is required.', 400);
  }

  return { email, password: body.password };
};
