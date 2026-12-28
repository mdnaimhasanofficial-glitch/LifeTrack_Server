import { AppError } from '../../utils/app-error.js';
import { isValidObjectId } from '../../utils/object-id.js';

export const validateAssignmentInput = (body = {}) => {
  const trainerId = body.trainer ?? body.trainerId;
  const userId = body.user ?? body.userId;

  if (!isValidObjectId(trainerId)) {
    throw new AppError('A valid trainer is required.', 400);
  }

  if (!isValidObjectId(userId)) {
    throw new AppError('A valid user is required.', 400);
  }

  if (String(trainerId) === String(userId)) {
    throw new AppError('A trainer cannot be assigned to themselves.', 400);
  }

  return {
    trainerId: String(trainerId),
    userId: String(userId),
  };
};

export const validateAssignmentStatusQuery = (query = {}) => {
  if (query.status === undefined || query.status === '') {
    return '';
  }

  if (!['active', 'inactive'].includes(query.status)) {
    throw new AppError('Status filter must be active or inactive.', 400);
  }

  return query.status;
};
