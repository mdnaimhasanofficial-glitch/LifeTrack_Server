import TrainerAssignment from './model.js';
import User from '../user/model.js';
import { AppError } from '../../utils/app-error.js';
import { getPagination } from '../../utils/query.js';
import { isAccountActive, normalizeRole, ROLES, userRoleFilter } from '../../utils/roles.js';
import { toMiniUser } from '../../utils/serializers.js';
import { assertValidObjectId } from '../../utils/object-id.js';
import { validateAssignmentInput, validateAssignmentStatusQuery } from './validation.js';

const ASSIGNMENT_POPULATE = [
  { path: 'trainer', select: 'name email profileImage role isActive' },
  { path: 'user', select: 'name email profileImage role isActive' },
];

export const serializeAssignment = (record) => {
  const source = typeof record.toObject === 'function' ? record.toObject() : record;

  return {
    id: String(source._id),
    trainer: toMiniUser(source.trainer),
    user: toMiniUser(source.user),
    status: source.status,
    assignedAt: source.assignedAt,
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
  };
};

export const getAssignments = async (query = {}) => {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20, maxLimit: 100 });
  const status = validateAssignmentStatusQuery(query);
  const filter = {};

  if (status) {
    filter.status = status;
  }

  const [records, total] = await Promise.all([
    TrainerAssignment.find(filter)
      .sort({ status: 1, assignedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate(ASSIGNMENT_POPULATE),
    TrainerAssignment.countDocuments(filter),
  ]);

  return {
    assignments: records.map(serializeAssignment),
    count: records.length,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const assignTrainerToUser = async (body = {}) => {
  const { trainerId, userId } = validateAssignmentInput(body);

  const [trainer, user] = await Promise.all([
    User.findById(trainerId),
    User.findById(userId),
  ]);

  if (!trainer || normalizeRole(trainer) !== ROLES.TRAINER) {
    throw new AppError('Trainer not found.', 404);
  }

  if (!user || normalizeRole(user) !== ROLES.USER) {
    throw new AppError('User not found.', 404);
  }

  if (!isAccountActive(trainer)) {
    throw new AppError('Only active trainers can be assigned to users.', 400);
  }

  if (!isAccountActive(user)) {
    throw new AppError('Only active users can be assigned to a trainer.', 400);
  }

  const currentActive = await TrainerAssignment.findOne({
    user: userId,
    status: 'active',
  });

  if (currentActive && String(currentActive.trainer) === String(trainerId)) {
    throw new AppError('This trainer is already assigned to the user.', 409);
  }

  let previousAssignmentId = null;

  if (currentActive) {
    currentActive.status = 'inactive';
    await currentActive.save();
    previousAssignmentId = String(currentActive._id);
  }

  let created;

  try {
    created = await TrainerAssignment.create({
      trainer: trainerId,
      user: userId,
      status: 'active',
      assignedAt: new Date(),
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError(
        'This user already has an active trainer assignment. Please refresh and try again.',
        409
      );
    }

    throw error;
  }

  const assignment = await TrainerAssignment.findById(created._id).populate(
    ASSIGNMENT_POPULATE
  );

  return {
    assignment: serializeAssignment(assignment),
    changed: Boolean(previousAssignmentId),
    previousAssignmentId,
  };
};

export const deactivateAssignment = async (assignmentId) => {
  assertValidObjectId(assignmentId, 'assignment');

  const assignment = await TrainerAssignment.findById(assignmentId).populate(
    ASSIGNMENT_POPULATE
  );

  if (!assignment) {
    throw new AppError('Trainer assignment not found.', 404);
  }

  if (assignment.status === 'active') {
    assignment.status = 'inactive';
    await assignment.save();
  }

  return serializeAssignment(assignment);
};

export const deactivateAssignmentsByTrainer = async (trainerId) => {
  return TrainerAssignment.updateMany(
    { trainer: trainerId, status: 'active' },
    { $set: { status: 'inactive' } }
  );
};

export const deactivateAssignmentsByUser = async (userId) => {
  return TrainerAssignment.updateMany(
    { user: userId, status: 'active' },
    { $set: { status: 'inactive' } }
  );
};

/**
 * Return the active assignment document for a trainer/user pair, or null.
 */
export const findActiveAssignment = async (trainerId, userId) => {
  return TrainerAssignment.findOne({
    trainer: trainerId,
    user: userId,
    status: 'active',
  });
};

/**
 * Return the active assignment for a user (used when attaching a trainer to an
 * admin-created workout plan), or null.
 */
export const findActiveAssignmentForUser = async (userId) => {
  return TrainerAssignment.findOne({ user: userId, status: 'active' });
};

/**
 * IDs of active, assigned regular users for a trainer. Inactive assignments,
 * inactive users, and non-user accounts are excluded.
 */
export const getActiveAssignedUserIds = async (trainerId) => {
  const assignedIds = await TrainerAssignment.distinct('user', {
    trainer: trainerId,
    status: 'active',
  });

  if (assignedIds.length === 0) {
    return [];
  }

  return User.find({
    _id: { $in: assignedIds },
    isActive: { $ne: false },
    ...userRoleFilter(),
  }).distinct('_id');
};
