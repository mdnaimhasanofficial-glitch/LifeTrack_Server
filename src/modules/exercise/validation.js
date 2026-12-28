import { AppError } from '../../utils/app-error.js';
import { parseDateValue, startOfDay } from '../../utils/date.js';
import { EXERCISE_TYPES } from './model.js';

const validateExerciseName = (value) => {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError('Exercise name is required.', 400);
  }

  const name = value.trim();

  if (name.length < 2 || name.length > 80) {
    throw new AppError('Exercise name must be between 2 and 80 characters long.', 400);
  }

  return name;
};

const validateExerciseType = (value) => {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError('Exercise type is required.', 400);
  }

  const normalized = value.trim().toLowerCase();
  const matchedType = EXERCISE_TYPES.find((type) => type.toLowerCase() === normalized);

  if (!matchedType) {
    throw new AppError(`Exercise type must be one of: ${EXERCISE_TYPES.join(', ')}.`, 400);
  }

  return matchedType;
};

const validateDuration = (value) => {
  if (value === undefined || value === null || value === '') {
    throw new AppError('Exercise duration is required.', 400);
  }

  const duration = Number(value);

  if (!Number.isFinite(duration) || !Number.isInteger(duration)) {
    throw new AppError('Exercise duration must be a whole number of minutes.', 400);
  }

  if (duration <= 0) {
    throw new AppError('Exercise duration must be greater than 0 minutes.', 400);
  }

  if (duration > 1440) {
    throw new AppError('Exercise duration cannot be more than 1,440 minutes.', 400);
  }

  return duration;
};

const validateDate = (value) => {
  const date = parseDateValue(value);

  if (!date) {
    throw new AppError('Please provide a valid exercise date.', 400);
  }

  return startOfDay(date);
};

const validateNotes = (value) => {
  if (value === undefined || value === null) {
    return '';
  }

  if (typeof value !== 'string') {
    throw new AppError('Exercise notes must be text.', 400);
  }

  const notes = value.trim();

  if (notes.length > 300) {
    throw new AppError('Notes must be at most 300 characters long.', 400);
  }

  return notes;
};

export const validateExerciseCreate = (body = {}) => {
  return {
    exerciseName: validateExerciseName(body.exerciseName),
    exerciseType: validateExerciseType(body.exerciseType),
    duration: validateDuration(body.duration),
    date:
      body.date === undefined || body.date === null || body.date === ''
        ? startOfDay(new Date())
        : validateDate(body.date),
    notes: validateNotes(body.notes),
  };
};

export const validateExerciseUpdate = (body = {}) => {
  const updates = {};

  if (body.exerciseName !== undefined) {
    updates.exerciseName = validateExerciseName(body.exerciseName);
  }

  if (body.exerciseType !== undefined) {
    updates.exerciseType = validateExerciseType(body.exerciseType);
  }

  if (body.duration !== undefined) {
    updates.duration = validateDuration(body.duration);
  }

  if (body.date !== undefined) {
    updates.date = validateDate(body.date);
  }

  if (body.notes !== undefined) {
    updates.notes = validateNotes(body.notes);
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('Provide at least one exercise field to update.', 400);
  }

  return updates;
};
