import { AppError } from './app-error.js';
import { endOfDay, parseDateValue, startOfDay } from './date.js';

/** Escape user input before using it inside a MongoDB $regex filter. */
export const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Build a case-insensitive search filter across the given fields. */
export const buildSearchFilter = (search, fields = []) => {
  if (typeof search !== 'string' || !search.trim() || fields.length === 0) {
    return null;
  }

  const pattern = new RegExp(escapeRegex(search.trim()), 'i');
  return { $or: fields.map((field) => ({ [field]: pattern })) };
};

export const getPagination = (query = {}, { defaultLimit = 100, maxLimit = 100 } = {}) => {
  const parsedPage = Number.parseInt(query.page, 10);
  const parsedLimit = Number.parseInt(query.limit, 10);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const requestedLimit =
    Number.isInteger(parsedLimit) && parsedLimit > 0 ? parsedLimit : defaultLimit;
  const limit = Math.min(requestedLimit, maxLimit);

  return { page, limit, skip: (page - 1) * limit };
};

/**
 * Build a date-range filter from ?date= or ?startDate=&endDate= query values.
 */
export const buildDateFilter = (query = {}) => {
  if (query.date !== undefined && query.date !== '') {
    const date = parseDateValue(query.date);

    if (!date) {
      throw new AppError('Invalid date filter. Use YYYY-MM-DD format.', 400);
    }

    return { $gte: startOfDay(date), $lte: endOfDay(date) };
  }

  const range = {};

  if (query.startDate !== undefined && query.startDate !== '') {
    const startDate = parseDateValue(query.startDate);

    if (!startDate) {
      throw new AppError('Invalid startDate filter. Use YYYY-MM-DD format.', 400);
    }

    range.$gte = startOfDay(startDate);
  }

  if (query.endDate !== undefined && query.endDate !== '') {
    const endDate = parseDateValue(query.endDate);

    if (!endDate) {
      throw new AppError('Invalid endDate filter. Use YYYY-MM-DD format.', 400);
    }

    range.$lte = endOfDay(endDate);
  }

  if (range.$gte && range.$lte && range.$gte > range.$lte) {
    throw new AppError('startDate cannot be after endDate.', 400);
  }

  return Object.keys(range).length > 0 ? range : null;
};
