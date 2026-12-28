import { AppError } from '../../utils/app-error.js';
import { ROLE_VALUES } from '../../utils/roles.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateName = (value) => {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError('Name is required.', 400);
  }

  const name = value.trim();

  if (name.length < 2 || name.length > 60) {
    throw new AppError('Name must be between 2 and 60 characters long.', 400);
  }

  return name;
};

const validateEmail = (value) => {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError('Email is required.', 400);
  }

  const email = value.trim().toLowerCase();

  if (!EMAIL_PATTERN.test(email)) {
    throw new AppError('Please provide a valid email address.', 400);
  }

  return email;
};

const validatePassword = (value) => {
  if (typeof value !== 'string' || value.length === 0) {
    throw new AppError('Password is required.', 400);
  }

  if (value.length < 8) {
    throw new AppError('Password must be at least 8 characters long.', 400);
  }

  if (value.length > 72) {
    throw new AppError('Password must be at most 72 characters long.', 400);
  }

  return value;
};

const validateSearch = (value) => {
  if (value === undefined || value === null) {
    return '';
  }

  if (typeof value !== 'string') {
    throw new AppError('Search must be text.', 400);
  }

  return value.trim().slice(0, 100);
};

const validateStatusFilter = (value) => {
  if (value === undefined || value === '' || value === 'all') {
    return '';
  }

  if (!['active', 'inactive'].includes(value)) {
    throw new AppError('Status filter must be active or inactive.', 400);
  }

  return value;
};

export const validateAdminListQuery = (query = {}) => ({
  search: validateSearch(query.search),
  status: validateStatusFilter(query.status),
});

export const validateTrainerCreateInput = (body = {}) => ({
  name: validateName(body.name),
  email: validateEmail(body.email),
  password: validatePassword(body.password),
});

export const validateTrainerUpdateInput = (body = {}) => {
  const updates = {};

  if (body.name !== undefined) {
    updates.name = validateName(body.name);
  }

  if (body.email !== undefined) {
    updates.email = validateEmail(body.email);
  }

  if (body.password !== undefined) {
    if (body.password === '') {
      throw new AppError('Password cannot be empty.', 400);
    }

    updates.password = validatePassword(body.password);
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('Provide a name, email, or password to update.', 400);
  }

  return updates;
};

export const validateStatusUpdateInput = (body = {}) => {
  if (typeof body.isActive !== 'boolean') {
    throw new AppError('isActive must be true or false.', 400);
  }

  return { isActive: body.isActive };
};

export const validateRoleUpdateInput = (body = {}) => {
  if (!ROLE_VALUES.includes(body.role)) {
    throw new AppError(`Role must be one of: ${ROLE_VALUES.join(', ')}.`, 400);
  }

  return { role: body.role };
};
