import { AppError } from '../../utils/app-error.js';
import { isValidObjectId } from '../../utils/object-id.js';

const validateText = (value, label, { min = 1, max, required = true } = {}) => {
  if (value === undefined || value === null) {
    if (!required) {
      return '';
    }

    throw new AppError(`${label} is required.`, 400);
  }

  if (typeof value !== 'string') {
    throw new AppError(`${label} must be text.`, 400);
  }

  const trimmed = value.trim();

  if (required && trimmed.length < min) {
    throw new AppError(`${label} must be at least ${min} characters long.`, 400);
  }

  if (trimmed.length > max) {
    throw new AppError(`${label} must be at most ${max} characters long.`, 400);
  }

  return trimmed;
};

const validateInteger = (value, label, { min, max, required = true } = {}) => {
  if (value === undefined || value === null || value === '') {
    if (!required) {
      return undefined;
    }

    throw new AppError(`${label} is required.`, 400);
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed)) {
    throw new AppError(`${label} must be a whole number.`, 400);
  }

  if (parsed < min || parsed > max) {
    throw new AppError(`${label} must be between ${min} and ${max}.`, 400);
  }

  return parsed;
};

const validateObjectId = (value, label) => {
  if (!isValidObjectId(value)) {
    throw new AppError(`A valid ${label} is required.`, 400);
  }

  return String(value);
};

const validateOptionalObjectId = (value, label) => {
  if (value === undefined) {
    return undefined;
  }

  if (value === null || value === '') {
    return null;
  }

  return validateObjectId(value, label);
};

const validateWorkoutExercises = (value) => {
  if (!Array.isArray(value) || value.length === 0) {
    throw new AppError('Add at least one exercise to the workout plan.', 400);
  }

  if (value.length > 50) {
    throw new AppError('A workout plan can include at most 50 exercises.', 400);
  }

  return value.map((exercise, index) => {
    const position = index + 1;

    if (!exercise || typeof exercise !== 'object' || Array.isArray(exercise)) {
      throw new AppError(`Exercise ${position} is invalid.`, 400);
    }

    return {
      exerciseName: validateText(exercise.exerciseName, `Exercise ${position} name`, {
        min: 2,
        max: 80,
      }),
      sets: validateInteger(exercise.sets, `Exercise ${position} sets`, {
        min: 1,
        max: 50,
      }),
      repetitions: validateInteger(
        exercise.repetitions,
        `Exercise ${position} repetitions`,
        { min: 1, max: 500 }
      ),
      notes: validateText(exercise.notes, `Exercise ${position} notes`, {
        min: 0,
        max: 200,
        required: false,
      }),
    };
  });
};

const validateStatusValue = (value, { required = false } = {}) => {
  if (value === undefined) {
    if (required) {
      throw new AppError('Status is required.', 400);
    }

    return undefined;
  }

  if (!['active', 'completed'].includes(value)) {
    throw new AppError('Status must be either active or completed.', 400);
  }

  return value;
};

export const validateWorkoutPlanCreateInput = (body = {}) => {
  const result = {
    title: validateText(body.title, 'Workout plan title', { min: 2, max: 100 }),
    description: validateText(body.description, 'Description', {
      min: 0,
      max: 1000,
      required: false,
    }),
    user: validateObjectId(body.user, 'user'),
    duration: validateInteger(body.duration, 'Duration', { min: 1, max: 1440 }),
    exercises: validateWorkoutExercises(body.exercises),
    status: validateStatusValue(body.status) || 'active',
    trainerId: validateOptionalObjectId(body.trainerId ?? body.trainer, 'trainer'),
  };

  if (result.trainerId === undefined) {
    result.trainerId = null;
  }

  return result;
};

export const validateWorkoutPlanUpdateInput = (body = {}) => {
  const updates = {};

  if (body.title !== undefined) {
    updates.title = validateText(body.title, 'Workout plan title', {
      min: 2,
      max: 100,
    });
  }

  if (body.description !== undefined) {
    updates.description = validateText(body.description, 'Description', {
      min: 0,
      max: 1000,
      required: false,
    });
  }

  if (body.user !== undefined) {
    updates.user = validateObjectId(body.user, 'user');
  }

  if (body.duration !== undefined) {
    updates.duration = validateInteger(body.duration, 'Duration', {
      min: 1,
      max: 1440,
    });
  }

  if (body.exercises !== undefined) {
    updates.exercises = validateWorkoutExercises(body.exercises);
  }

  if (body.status !== undefined) {
    updates.status = validateStatusValue(body.status);
  }

  if (body.trainerId !== undefined || body.trainer !== undefined) {
    updates.trainerId = validateOptionalObjectId(
      body.trainerId !== undefined ? body.trainerId : body.trainer,
      'trainer'
    );
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('Provide at least one field to update.', 400);
  }

  return updates;
};

export const validateWorkoutPlanListQuery = (query = {}) => {
  const status = query.status || '';

  if (status && !['active', 'completed'].includes(status)) {
    throw new AppError('Status filter must be active or completed.', 400);
  }

  const userId = query.userId ? validateObjectId(query.userId, 'user') : '';
  const trainerId = query.trainerId ? validateObjectId(query.trainerId, 'trainer') : '';
  const search =
    typeof query.search === 'string' && query.search.trim()
      ? query.search.trim().slice(0, 100)
      : '';

  return { status, userId, trainerId, search };
};
