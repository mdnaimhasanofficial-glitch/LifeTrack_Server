import User from '../user/model.js';
import Exercise from '../exercise/model.js';
import Feedback from '../feedback/model.js';
import WorkoutPlan from '../workout-plan/model.js';
import TrainerAssignment from '../trainer-assignment/model.js';
import { AppError } from '../../utils/app-error.js';
import { buildDateFilter, buildSearchFilter, getPagination } from '../../utils/query.js';
import { isAccountActive, normalizeRole, ROLES, userRoleFilter } from '../../utils/roles.js';
import { toMiniUser } from '../../utils/serializers.js';
import { assertValidObjectId } from '../../utils/object-id.js';
import { serializeExercise } from '../exercise/service.js';
import {
  PLAN_POPULATE,
  buildTrainerPlanFilter,
  serializeWorkoutPlan,
} from '../workout-plan/service.js';
import { FEEDBACK_POPULATE, serializeFeedback } from '../feedback/service.js';
import { validateTrainerUserQuery } from './validation.js';

const USER_POPULATE_FIELDS = 'name email profileImage role isActive createdAt';

const getActiveAssignments = async (trainerId) => {
  const assignments = await TrainerAssignment.find({
    trainer: trainerId,
    status: 'active',
  })
    .sort({ assignedAt: -1, createdAt: -1 })
    .populate('user', USER_POPULATE_FIELDS);

  return assignments.filter(
    (assignment) =>
      assignment.user &&
      normalizeRole(assignment.user) === ROLES.USER &&
      isAccountActive(assignment.user)
  );
};

const getActivePlanCountsByUser = async (userIds) => {
  if (userIds.length === 0) {
    return new Map();
  }

  const grouped = await WorkoutPlan.aggregate([
    { $match: { user: { $in: userIds }, status: 'active' } },
    { $group: { _id: '$user', count: { $sum: 1 } } },
  ]);

  return new Map(grouped.map((item) => [String(item._id), item.count]));
};

const getAssignedUserOrThrow = async (trainerId, userId) => {
  assertValidObjectId(userId, 'user');

  const assignment = await TrainerAssignment.findOne({
    trainer: trainerId,
    user: userId,
    status: 'active',
  });

  if (!assignment) {
    throw new AppError('Assigned user not found.', 404);
  }

  const user = await User.findOne({
    _id: userId,
    isActive: { $ne: false },
    ...userRoleFilter(),
  });

  if (!user) {
    throw new AppError('Assigned user not found.', 404);
  }

  return { user, assignment };
};

export const listAssignedUsers = async (trainer, query = {}) => {
  const filters = validateTrainerUserQuery(query);
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20, maxLimit: 100 });
  const assignments = await getActiveAssignments(trainer._id);
  const assignmentByUser = new Map(
    assignments.map((assignment) => [String(assignment.user._id), assignment])
  );
  const assignedIds = assignments.map((assignment) => assignment.user._id);

  if (assignedIds.length === 0) {
    return {
      users: [],
      count: 0,
      pagination: { page, limit, total: 0, totalPages: 0 },
    };
  }

  const baseFilter = {
    _id: { $in: assignedIds },
    isActive: { $ne: false },
    ...userRoleFilter(),
  };
  const searchFilter = buildSearchFilter(filters.search, ['name', 'email']);
  const filter = searchFilter ? { $and: [baseFilter, searchFilter] } : baseFilter;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ name: 1, createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  const activePlanCounts = await getActivePlanCountsByUser(users.map((user) => user._id));

  return {
    users: users.map((user) => {
      const assignment = assignmentByUser.get(String(user._id));

      return {
        ...toMiniUser(user),
        createdAt: user.createdAt,
        assignedAt: assignment?.assignedAt || null,
        activeWorkoutPlans: activePlanCounts.get(String(user._id)) || 0,
      };
    }),
    count: users.length,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getAssignedUserProfile = async (trainer, userId) => {
  const { user, assignment } = await getAssignedUserOrThrow(trainer._id, userId);

  const [activeWorkoutPlans, totalWorkoutPlans] = await Promise.all([
    WorkoutPlan.countDocuments({ user: user._id, status: 'active' }),
    WorkoutPlan.countDocuments({ user: user._id }),
  ]);

  return {
    user: {
      ...toMiniUser(user),
      createdAt: user.createdAt,
    },
    assignment: {
      id: String(assignment._id),
      status: assignment.status,
      assignedAt: assignment.assignedAt,
    },
    stats: {
      activeWorkoutPlans,
      totalWorkoutPlans,
    },
  };
};

export const getAssignedUserExercises = async (trainer, userId, query = {}) => {
  const { user } = await getAssignedUserOrThrow(trainer._id, userId);
  const { page, limit, skip } = getPagination(query, { defaultLimit: 50, maxLimit: 100 });
  const dateRange = buildDateFilter(query);
  const filter = { user: user._id };

  if (dateRange) {
    filter.date = dateRange;
  }

  const [records, total, totals] = await Promise.all([
    Exercise.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Exercise.countDocuments(filter),
    Exercise.aggregate([
      { $match: filter },
      { $group: { _id: null, totalDuration: { $sum: '$duration' } } },
    ]),
  ]);

  return {
    user: toMiniUser(user),
    records: records.map(serializeExercise),
    count: records.length,
    totalDuration: totals[0]?.totalDuration || 0,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getTrainerDashboard = async (trainer) => {
  const assignments = await getActiveAssignments(trainer._id);
  const assignedIds = assignments.map((assignment) => assignment.user._id);
  const planFilter = buildTrainerPlanFilter(trainer._id, assignedIds);

  const [
    activeWorkoutPlans,
    totalWorkoutPlans,
    totalFeedback,
    recentWorkoutPlans,
    recentFeedback,
  ] = await Promise.all([
    WorkoutPlan.countDocuments({ ...planFilter, status: 'active' }),
    WorkoutPlan.countDocuments(planFilter),
    Feedback.countDocuments({ trainer: trainer._id }),
    WorkoutPlan.find(planFilter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(5)
      .populate(PLAN_POPULATE),
    Feedback.find({ trainer: trainer._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate(FEEDBACK_POPULATE),
  ]);

  const overviewAssignments = assignments.slice(0, 5);
  const activePlanCounts = await getActivePlanCountsByUser(
    overviewAssignments.map((assignment) => assignment.user._id)
  );

  return {
    stats: {
      assignedUsers: assignments.length,
      activeWorkoutPlans,
      totalWorkoutPlans,
      totalFeedback,
    },
    recentWorkoutPlans: recentWorkoutPlans.map(serializeWorkoutPlan),
    recentFeedback: recentFeedback.map(serializeFeedback),
    assignedUsers: overviewAssignments.map((assignment) => ({
      ...toMiniUser(assignment.user),
      assignedAt: assignment.assignedAt,
      activeWorkoutPlans: activePlanCounts.get(String(assignment.user._id)) || 0,
    })),
  };
};
