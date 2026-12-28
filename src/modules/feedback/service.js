import Feedback from './model.js';
import User from '../user/model.js';
import WorkoutPlan from '../workout-plan/model.js';
import { AppError } from '../../utils/app-error.js';
import { assertValidObjectId } from '../../utils/object-id.js';
import { getPagination } from '../../utils/query.js';
import { normalizeRole, ROLES, userRoleFilter } from '../../utils/roles.js';
import { toMiniUser } from '../../utils/serializers.js';
import { findActiveAssignment } from '../trainer-assignment/service.js';
import {
  validateFeedbackCreateInput,
  validateFeedbackListQuery,
} from './validation.js';

export const FEEDBACK_POPULATE = [
  { path: 'trainer', select: 'name email profileImage role isActive' },
  { path: 'user', select: 'name email profileImage role isActive' },
  { path: 'workoutPlan', select: 'title status duration' },
];

export const serializeFeedback = (record) => {
  const source = typeof record.toObject === 'function' ? record.toObject() : record;
  const plan = source.workoutPlan;
  const planId = plan?._id ?? plan?.id;

  return {
    id: String(source._id),
    trainer: toMiniUser(source.trainer),
    user: toMiniUser(source.user),
    workoutPlan:
      plan && planId
        ? {
            id: String(planId),
            title: plan.title || '',
            status: plan.status || '',
          }
        : null,
    message: source.message,
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
  };
};

export const createFeedback = async (actor, body = {}) => {
  if (normalizeRole(actor) !== ROLES.TRAINER) {
    throw new AppError('Only trainers can provide feedback.', 403);
  }

  const input = validateFeedbackCreateInput(body);

  const targetUser = await User.findOne({
    _id: input.user,
    isActive: { $ne: false },
    ...userRoleFilter(),
  });

  if (!targetUser) {
    throw new AppError('User not found.', 404);
  }

  const assignment = await findActiveAssignment(actor._id, targetUser._id);

  if (!assignment) {
    throw new AppError('You can only provide feedback to your assigned users.', 403);
  }

  let workoutPlan = null;

  if (input.workoutPlan) {
    workoutPlan = await WorkoutPlan.findById(input.workoutPlan);

    if (!workoutPlan) {
      throw new AppError('Workout plan not found.', 404);
    }

    if (String(workoutPlan.user) !== String(targetUser._id)) {
      throw new AppError('Selected workout plan is not assigned to this user.', 400);
    }

    if (String(workoutPlan.createdBy) !== String(actor._id)) {
      throw new AppError('You can only give feedback on workout plans you created.', 403);
    }
  }

  const created = await Feedback.create({
    trainer: actor._id,
    user: targetUser._id,
    workoutPlan: workoutPlan ? workoutPlan._id : null,
    message: input.message,
  });

  const populated = await Feedback.findById(created._id).populate(FEEDBACK_POPULATE);
  return serializeFeedback(populated);
};

export const listFeedback = async (actor, query = {}) => {
  const role = normalizeRole(actor);
  const filters = validateFeedbackListQuery(query);
  const { page, limit, skip } = getPagination(query, { defaultLimit: 50, maxLimit: 100 });
  const filter = {};

  if (role === ROLES.TRAINER) {
    filter.trainer = actor._id;

    if (filters.userId) {
      filter.user = filters.userId;
    }
  } else if (role === ROLES.USER) {
    filter.user = actor._id;

    if (filters.trainerId) {
      filter.trainer = filters.trainerId;
    }
  } else if (role === ROLES.ADMIN) {
    if (filters.trainerId) filter.trainer = filters.trainerId;
    if (filters.userId) filter.user = filters.userId;
  } else {
    throw new AppError('You do not have permission to view feedback.', 403);
  }

  if (filters.workoutPlanId) {
    filter.workoutPlan = filters.workoutPlanId;
  }

  const [records, total] = await Promise.all([
    Feedback.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate(FEEDBACK_POPULATE),
    Feedback.countDocuments(filter),
  ]);

  return {
    feedback: records.map(serializeFeedback),
    count: records.length,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getFeedbackById = async (actor, feedbackId) => {
  assertValidObjectId(feedbackId, 'feedback');

  const feedback = await Feedback.findById(feedbackId).populate(FEEDBACK_POPULATE);

  if (!feedback) {
    throw new AppError('Feedback not found.', 404);
  }

  const role = normalizeRole(actor);

  if (role === ROLES.TRAINER && String(feedback.trainer?._id) !== String(actor._id)) {
    throw new AppError('Feedback not found.', 404);
  }

  if (role === ROLES.USER && String(feedback.user?._id) !== String(actor._id)) {
    throw new AppError('Feedback not found.', 404);
  }

  if (![ROLES.ADMIN, ROLES.TRAINER, ROLES.USER].includes(role)) {
    throw new AppError('Feedback not found.', 404);
  }

  return serializeFeedback(feedback);
};
