import { AppError } from './app-error.js';

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

export const isValidObjectId = (value) => OBJECT_ID_PATTERN.test(String(value ?? ''));

export const assertValidObjectId = (value, label = 'record') => {
  if (!isValidObjectId(value)) {
    throw new AppError(`Invalid ${label} ID.`, 400);
  }

  return value;
};
