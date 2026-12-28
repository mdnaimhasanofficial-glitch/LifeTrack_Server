import { AppError } from '../../utils/app-error.js';
import { parseDateValue, startOfDay } from '../../utils/date.js';

const validateAmount = (value) => {
  if (value === undefined || value === null || value === '') {
    throw new AppError('Water amount is required.', 400);
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    throw new AppError('Water amount must be a valid number.', 400);
  }

  if (!Number.isInteger(amount)) {
    throw new AppError('Water amount must be a whole number of milliliters.', 400);
  }

  if (amount <= 0) {
    throw new AppError('Water amount must be greater than 0 ml.', 400);
  }

  if (amount > 5000) {
    throw new AppError('Water amount cannot be more than 5,000 ml in one entry.', 400);
  }

  return amount;
};

const validateDate = (value) => {
  const date = parseDateValue(value);

  if (!date) {
    throw new AppError('Please provide a valid water date.', 400);
  }

  return startOfDay(date);
};

export const validateWaterCreate = (body = {}) => {
  const amount = validateAmount(body.amount);
  const date =
    body.date === undefined || body.date === null || body.date === ''
      ? startOfDay(new Date())
      : validateDate(body.date);

  return { amount, date };
};

export const validateWaterUpdate = (body = {}) => {
  const updates = {};

  if (body.amount !== undefined) {
    updates.amount = validateAmount(body.amount);
  }

  if (body.date !== undefined) {
    updates.date = validateDate(body.date);
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('Provide an amount or date to update.', 400);
  }

  return updates;
};
