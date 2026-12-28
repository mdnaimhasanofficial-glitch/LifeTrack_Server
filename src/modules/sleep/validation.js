import { AppError } from '../../utils/app-error.js';
import { parseDateValue, startOfDay } from '../../utils/date.js';

const parseRequiredDate = (value, label) => {
  if (value === undefined || value === null || value === '') {
    throw new AppError(`${label} is required.`, 400);
  }

  const date = parseDateValue(value);

  if (!date) {
    throw new AppError(`${label} must be a valid date and time.`, 400);
  }

  return date;
};

const validateNotes = (value) => {
  if (value === undefined || value === null) {
    return '';
  }

  if (typeof value !== 'string') {
    throw new AppError('Sleep notes must be text.', 400);
  }

  const notes = value.trim();

  if (notes.length > 300) {
    throw new AppError('Notes must be at most 300 characters long.', 400);
  }

  return notes;
};

/**
 * Validate a complete sleep session and calculate its duration and day.
 */
export const validateSleepRange = (sleepTimeValue, wakeTimeValue) => {
  const sleepTime = parseRequiredDate(sleepTimeValue, 'Bedtime');
  const wakeTime = parseRequiredDate(wakeTimeValue, 'Wake-up time');

  if (wakeTime.getTime() <= sleepTime.getTime()) {
    throw new AppError('Wake-up time must be after bedtime.', 400);
  }

  const duration = Math.round((wakeTime.getTime() - sleepTime.getTime()) / 60000);

  if (duration < 1) {
    throw new AppError('Sleep duration must be at least 1 minute.', 400);
  }

  if (duration > 1440) {
    throw new AppError('Sleep duration cannot be more than 24 hours.', 400);
  }

  return {
    sleepTime,
    wakeTime,
    duration,
    date: startOfDay(sleepTime),
  };
};

export const validateSleepCreate = (body = {}) => {
  const timing = validateSleepRange(body.sleepTime, body.wakeTime);

  return {
    ...timing,
    notes: validateNotes(body.notes),
  };
};

export const validateSleepUpdate = (body = {}) => {
  const updates = {};

  if (body.sleepTime !== undefined) {
    updates.sleepTime = parseRequiredDate(body.sleepTime, 'Bedtime');
  }

  if (body.wakeTime !== undefined) {
    updates.wakeTime = parseRequiredDate(body.wakeTime, 'Wake-up time');
  }

  if (body.notes !== undefined) {
    updates.notes = validateNotes(body.notes);
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('Provide at least one sleep field to update.', 400);
  }

  return updates;
};
