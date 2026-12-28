import WorkoutPlan from './model.js';
import User from '../user/model.js';
import { AppError } from '../../utils/app-error.js';
import { assertValidObjectId } from '../../utils/object-id.js';
import { escapeRegex, getPagination } from '../../utils/query.js';
import { isAccountActive, normalizeRole, ROLES, userRoleFilter } from '../../utils/roles.js';
import { toMiniUser } from '../../utils/serializers.js';
import {
  findActiveAssignment,
  findActiveAssignmentForUser,
  getActiveAssignedUserIds,
} from '../trainer-assignment/service.js';
import {
  validateWorkoutPlanCreateInput,
  validateWorkoutPlanListQuery,
  validateWorkoutPlanUpdateInput,
} from './validation.js';

export const PLAN_POPULATE = [
  { path: 'createdBy', select: 'name email profileImage role isActive' },
  { path: 'trainer', select: 'name email profileImage role isActive' },
  { path: 'user', select: 'name email profileImage role isActive' },
];

export const serializeWorkoutPlan = (record) => {
  const source = typeof record.toObject === 'function' ? record.toObject() : record;

  return {
    id: String(source._id),
    title: source.title,
    description: source.description || '',
    createdBy: toMiniUser(source.createdBy),
    creatorRole: source.creatorRole,
    trainer: toMiniUser(source.trainer),
    user: toMiniUser(source.user),
    exercises: (source.exercises || []).map((exercise) => ({
      exerciseName: exercise.exerciseName,
      sets: exercise.sets,
      repetitions: exercise.repetitions,
      notes: exercise.notes || '',
    })),
    duration: source.duration,
    status: source.status,
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
  };
};

const getActivePlanUser = async (userId, message) => {
  const user = await User.findOne({
    _id: userId,
    isActive: { $ne: false },
    ...userRoleFilter(),
  });

  if (!user) {
    throw new AppError(message, 400);
  }

  return user;
};

const getActivePlanTrainer = async (trainerId) => {
  const trainer = await User.findOne({
    _id: trainerId,
    role: ROLES.TRAINER,
    isActive: { $ne: false },
  });

  if (!trainer) {
    throw new AppError('Selected trainer was not found or is inactive.', 400);
  }

  return trainer;
};

const getPopulatedPlanById = async (planId) => {
  const plan = await WorkoutPlan.findById(planId).populate(PLAN_POPULATE);

  if (!plan) {
    throw new AppError('Workout plan not found.', 404);
  }

  return serializeWorkoutPlan(plan);
};

const emptyListResult = (page, limit) => ({
  plans: [],
  count: 0,
  pagination: {
    page,
    limit,
    total: 0,
    totalPages: 0,
  },
});

export const createWorkoutPlan = async (actor, body = {}) => {
  const role = normalizeRole(actor);
  const input = validateWorkoutPlanCreateInput(body);

  if (![ROLES.ADMIN, ROLES.TRAINER].includes(role)) {
    throw new AppError('You do not have permission to create workout plans.', 403);
  }

  await getActivePlanUser(
    input.user,
    'Workout plans can only be assigned to active users.'
  );

  let trainerId = input.trainerId ?? null;
  let creatorRole = ROLES.ADMIN;

  if (role === ROLES.TRAINER) {
    const assignment = await findActiveAssignment(actor._id, input.user);

    if (!assignment) {
      throw new AppError(
        'You can only create workout plans for your assigned users.',
        403
      );
    }

    trainerId = actor._id;
    creatorRole = ROLES.TRAINER;
  } else if (trainerId) {
    await getActivePlanTrainer(trainerId);
  } else {
    // Admin-created plans automatically reference the user's active trainer
    // when one exists, while remaining optional.
    const assignment = await findActiveAssignmentForUser(input.user);
    trainerId = assignment?.trainer ?? null;
  }

  const created = await WorkoutPlan.create({
    title: input.title,
    description: input.description,
    createdBy: actor._id,
    creatorRole,
    trainer: trainerId,
    user: input.user,
    exercises: input.exercises,
    duration: input.duration,
    status: input.status,
  });

  return getPopulatedPlanById(created._id);
};

export const listWorkoutPlans = async (actor, query = {}) => {
  const role = normalizeRole(actor);
  const filters = validateWorkoutPlanListQuery(query);
  const { page, limit, skip } = getPagination(query, { defaultLimit: 50, maxLimit: 100 });
  const filter = {};

  if (role === ROLES.TRAINER) {
    const assignedIds = await getActiveAssignedUserIds(actor._id);
    const assignedStrings = assignedIds.map(String);

    if (filters.userId && !assignedStrings.includes(filters.userId)) {
      return emptyListResult(page, limit);
    }

    filter.createdBy = actor._id;
    filter.creatorRole = ROLES.TRAINER;
    filter.user = filters.userId ? filters.userId : { $in: assignedIds };
  } else if (role === ROLES.USER) {
    if (filters.userId && filters.userId !== String(actor._id)) {
      return emptyListResult(page, limit);
    }

    filter.user = actor._id;
  } else if (role === ROLES.ADMIN) {
    if (filters.userId) {
      filter.user = filters.userId;
    }

    if (filters.trainerId) {
      filter.trainer = filters.trainerId;
    }
  } else {
    throw new AppError('You do not have permission to view workout plans.', 403);
  }

  if (filters.status) {
    filter.status = filters.status;
  }

  if (filters.search) {
    filter.title = new RegExp(escapeRegex(filters.search), 'i');
  }

  const [records, total] = await Promise.all([
    WorkoutPlan.find(filter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate(PLAN_POPULATE),
    WorkoutPlan.countDocuments(filter),
  ]);

  return {
    plans: records.map(serializeWorkoutPlan),
    count: records.length,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const findAccessiblePlan = async (actor, planId) => {
  assertValidObjectId(planId, 'workout plan');

  const plan = await WorkoutPlan.findById(planId);

  if (!plan) {
    throw new AppError('Workout plan not found.', 404);
  }

  const role = normalizeRole(actor);

  if (role === ROLES.ADMIN) {
    return plan;
  }

  if (role === ROLES.TRAINER) {
    if (
      String(plan.createdBy) !== String(actor._id) ||
      plan.creatorRole !== ROLES.TRAINER
    ) {
      throw new AppError('Workout plan not found.', 404);
    }

    const assignment = await findActiveAssignment(actor._id, plan.user);

    if (!assignment) {
      throw new AppError('Workout plan not found.', 404);
    }

    return plan;
  }

  if (String(plan.user) !== String(actor._id)) {
    throw new AppError('Workout plan not found.', 404);
  }

  return plan;
};

export const getWorkoutPlanById = async (actor, planId) => {
  const plan = await findAccessiblePlan(actor, planId);
  return getPopulatedPlanById(plan._id);
};

export const updateWorkoutPlan = async (actor, planId, body = {}) => {
  const role = normalizeRole(actor);

  if (![ROLES.ADMIN, ROLES.TRAINER].includes(role)) {
    throw new AppError('You do not have permission to update workout plans.', 403);
  }

  const plan = await findAccessiblePlan(actor, planId);
  const updates = validateWorkoutPlanUpdateInput(body);

  if (updates.user !== undefined && String(updates.user) !== String(plan.user)) {
    await getActivePlanUser(
      updates.user,
      'Workout plans can only be assigned to active users.'
    );

    if (role === ROLES.TRAINER) {
      const assignment = await findActiveAssignment(actor._id, updates.user);

      if (!assignment) {
        throw new AppError(
          'You can only assign workout plans to your assigned users.',
          403
        );
      }
    }

    plan.user = updates.user;
  }

  if (updates.trainerId !== undefined) {
    if (role !== ROLES.ADMIN) {
      throw new AppError('Only admins can change the plan trainer.', 403);
    }

    if (updates.trainerId === null) {
      plan.trainer = null;
    } else {
      await getActivePlanTrainer(updates.trainerId);
      plan.trainer = updates.trainerId;
    }
  }

  if (updates.title !== undefined) plan.title = updates.title;
  if (updates.description !== undefined) plan.description = updates.description;
  if (updates.duration !== undefined) plan.duration = updates.duration;
  if (updates.exercises !== undefined) plan.exercises = updates.exercises;
  if (updates.status !== undefined) plan.status = updates.status;

  await plan.save();
  return getPopulatedPlanById(plan._id);
};

export const completeWorkoutPlan = async (actor, planId) => {
  if (normalizeRole(actor) !== ROLES.USER) {
    throw new AppError('Only users can mark assigned workout plans as completed.', 403);
  }

  assertValidObjectId(planId, 'workout plan');

  const plan = await WorkoutPlan.findOne({ _id: planId, user: actor._id });

  if (!plan) {
    throw new AppError('Workout plan not found.', 404);
  }

  if (plan.status !== 'completed') {
    plan.status = 'completed';
    await plan.save();
  }

  return getPopulatedPlanById(plan._id);
};

export const deleteWorkoutPlan = async (actor, planId) => {
  const role = normalizeRole(actor);

  if (![ROLES.ADMIN, ROLES.TRAINER].includes(role)) {
    throw new AppError('You do not have permission to delete workout plans.', 403);
  }

  const plan = await findAccessiblePlan(actor, planId);
  await plan.deleteOne();

  return { id: String(plan._id) };
};

export const buildTrainerPlanFilter = (trainerId, assignedUserIds) => ({
  createdBy: trainerId,
  creatorRole: ROLES.TRAINER,
  user: { $in: assignedUserIds },
});

export const isActiveAccount = isAccountActive;
