import { AppError } from '../../utils/app-error.js';

export const validateTrainerUserQuery = (query = {}) => {
  if (query.search !== undefined && query.search !== null && typeof query.search !== 'string') {
    throw new AppError('Search must be text.', 400);
  }

  return {
    search: typeof query.search === 'string' ? query.search.trim().slice(0, 100) : '',
  };
};
