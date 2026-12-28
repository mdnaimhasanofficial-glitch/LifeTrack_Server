import { AppError } from '../../utils/app-error.js';
import { isValidObjectId } from '../../utils/object-id.js';

const validateOptionalObjectId = (value, label) => {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  if (!isValidObjectId(value)) {
    throw new AppError(`A valid ${label} is required.`, 400);
  }

  return String(value);
};

export const validateFeedbackCreateInput = (body = {}) => {
  const userValue = body.user ?? body.userId;

  if (!isValidObjectId(userValue)) {
    throw new AppError('A valid user is required.', 400);
  }

  if (typeof body.message !== 'string' || !body.message.trim()) {
    throw new AppError('Feedback message is required.', 400);
  }

  const message = body.message.trim();

  if (message.length > 1000) {
    throw new AppError('Feedback message must be at most 1,000 characters long.', 400);
  }

  return {
    user: String(userValue),
    workoutPlan: validateOptionalObjectId(
      body.workoutPlan ?? body.workoutPlanId,
      'workout plan'
    ),
    message,
  };
};

export const validateFeedbackListQuery = (query = {}) => {
  return {
    userId: validateOptionalObjectId(query.userId, 'user') || '',
    trainerId: validateOptionalObjectId(query.trainerId, 'trainer') || '',
    workoutPlanId: validateOptionalObjectId(query.workoutPlanId, 'workout plan') || '',
  };
};
