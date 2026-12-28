import { AppError } from '../../utils/app-error.js';

/**
 * Validate PATCH /api/users/me input. Email is intentionally read-only.
 */
export const validateProfileUpdate = (body = {}) => {
  if (body.email !== undefined) {
    throw new AppError('Email cannot be changed.', 400);
  }

  if (body.role !== undefined) {
    throw new AppError('Role cannot be changed from the profile.', 400);
  }

  if (body.isActive !== undefined) {
    throw new AppError('Account status cannot be changed from the profile.', 400);
  }

  const updates = {};

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim()) {
      throw new AppError('Name is required.', 400);
    }

    const name = body.name.trim();

    if (name.length < 2 || name.length > 60) {
      throw new AppError('Name must be between 2 and 60 characters long.', 400);
    }

    updates.name = name;
  }

  if (body.waterGoal !== undefined) {
    const waterGoal = Number(body.waterGoal);

    if (!Number.isFinite(waterGoal) || !Number.isInteger(waterGoal)) {
      throw new AppError('Daily water goal must be a whole number.', 400);
    }

    if (waterGoal < 500 || waterGoal > 6000) {
      throw new AppError('Daily water goal must be between 500 ml and 6,000 ml.', 400);
    }

    updates.waterGoal = waterGoal;
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('Provide a name or daily water goal to update.', 400);
  }

  return updates;
};
