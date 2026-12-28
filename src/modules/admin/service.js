import bcrypt from 'bcrypt';
import User from '../user/model.js';
import TrainerAssignment from '../trainer-assignment/model.js';
import WorkoutPlan from '../workout-plan/model.js';
import Feedback from '../feedback/model.js';
import { toPublicUser } from '../user/service.js';
import { AppError } from '../../utils/app-error.js';
import { assertValidObjectId } from '../../utils/object-id.js';
import { buildSearchFilter, getPagination } from '../../utils/query.js';
import { isAccountActive, normalizeRole, ROLES, userRoleFilter } from '../../utils/roles.js';
import { toMiniUser } from '../../utils/serializers.js';
import {
  deactivateAssignmentsByTrainer,
  deactivateAssignmentsByUser,
  serializeAssignment,
} from '../trainer-assignment/service.js';
import {
  validateAdminListQuery,
  validateRoleUpdateInput,
  validateStatusUpdateInput,
  validateTrainerCreateInput,
  validateTrainerUpdateInput,
} from './validation.js';

const SALT_ROUNDS = 10;
const ASSIGNMENT_POPULATE = [
  { path: 'trainer', select: 'name email profileImage role isActive' },
  { path: 'user', select: 'name email profileImage role isActive' },
];

const buildStatusSearchFilter = (baseFilter, { search, status }) => {
  const conditions = [baseFilter];

  if (status === 'active') {
    conditions.push({ isActive: { $ne: false } });
  } else if (status === 'inactive') {
    conditions.push({ isActive: false });
  }

  const searchFilter = buildSearchFilter(search, ['name', 'email']);

  if (searchFilter) {
    conditions.push(searchFilter);
  }

  return conditions.length === 1 ? conditions[0] : { $and: conditions };
};

const getTrainerAssignedCounts = async (trainerIds) => {
  if (trainerIds.length === 0) {
    return new Map();
  }

  const groups = await TrainerAssignment.aggregate([
    { $match: { trainer: { $in: trainerIds }, status: 'active' } },
    { $group: { _id: '$trainer', count: { $sum: 1 } } },
  ]);

  return new Map(groups.map((group) => [String(group._id), group.count]));
};

export const getAdminOverview = async () => {
  const [
    totalUsers,
    activeUsers,
    totalTrainers,
    activeTrainers,
    activeAssignments,
    totalWorkoutPlans,
    activeWorkoutPlans,
    totalFeedback,
    recentUsers,
    recentAssignments,
  ] = await Promise.all([
    User.countDocuments(userRoleFilter()),
    User.countDocuments({ $and: [userRoleFilter(), { isActive: { $ne: false } }] }),
    User.countDocuments({ role: ROLES.TRAINER }),
    User.countDocuments({ role: ROLES.TRAINER, isActive: { $ne: false } }),
    TrainerAssignment.countDocuments({ status: 'active' }),
    WorkoutPlan.countDocuments(),
    WorkoutPlan.countDocuments({ status: 'active' }),
    Feedback.countDocuments(),
    User.find(userRoleFilter()).sort({ createdAt: -1 }).limit(5),
    TrainerAssignment.find()
      .sort({ assignedAt: -1, createdAt: -1 })
      .limit(5)
      .populate(ASSIGNMENT_POPULATE),
  ]);

  return {
    stats: {
      totalUsers,
      activeUsers,
      inactiveUsers: Math.max(0, totalUsers - activeUsers),
      totalTrainers,
      activeTrainers,
      inactiveTrainers: Math.max(0, totalTrainers - activeTrainers),
      activeAssignments,
      totalWorkoutPlans,
      activeWorkoutPlans,
      completedWorkoutPlans: Math.max(0, totalWorkoutPlans - activeWorkoutPlans),
      totalFeedback,
    },
    recentUsers: recentUsers.map(toPublicUser),
    recentAssignments: recentAssignments.map(serializeAssignment),
  };
};

export const listUsers = async (query = {}) => {
  const filters = validateAdminListQuery(query);
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20, maxLimit: 100 });
  const filter = buildStatusSearchFilter(userRoleFilter(), filters);

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((user) => user._id);
  const assignments =
    userIds.length > 0
      ? await TrainerAssignment.find({ user: { $in: userIds }, status: 'active' }).populate(
          'trainer',
          'name email profileImage role isActive'
        )
      : [];
  const assignmentByUser = new Map(
    assignments.map((assignment) => [String(assignment.user), assignment])
  );

  return {
    users: users.map((user) => {
      const assignment = assignmentByUser.get(String(user._id));
      const trainer =
        assignment?.trainer && isAccountActive(assignment.trainer)
          ? toMiniUser(assignment.trainer)
          : null;

      return {
        ...toPublicUser(user),
        assignedTrainer: trainer,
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

export const getUserDetails = async (userId) => {
  assertValidObjectId(userId, 'user');

  const user = await User.findOne({ _id: userId, ...userRoleFilter() });

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const assignment = await TrainerAssignment.findOne({
    user: user._id,
    status: 'active',
  }).populate('trainer', 'name email profileImage role isActive');

  const trainer =
    assignment?.trainer && isAccountActive(assignment.trainer)
      ? toMiniUser(assignment.trainer)
      : null;

  const [totalWorkoutPlans, activeWorkoutPlans, totalFeedback] = await Promise.all([
    WorkoutPlan.countDocuments({ user: user._id }),
    WorkoutPlan.countDocuments({ user: user._id, status: 'active' }),
    Feedback.countDocuments({ user: user._id }),
  ]);

  return {
    user: {
      ...toPublicUser(user),
      assignedTrainer: trainer,
      assignedAt: trainer ? assignment.assignedAt : null,
    },
    stats: {
      totalWorkoutPlans,
      activeWorkoutPlans,
      totalFeedback,
    },
  };
};

export const updateUserStatus = async (userId, body, actingAdminId) => {
  assertValidObjectId(userId, 'user');
  const { isActive } = validateStatusUpdateInput(body);

  if (String(userId) === String(actingAdminId)) {
    throw new AppError('You cannot change your own account status.', 400);
  }

  const user = await User.findOne({ _id: userId, ...userRoleFilter() });

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  user.isActive = isActive;
  await user.save();

  if (!isActive) {
    await deactivateAssignmentsByUser(user._id);
  }

  return toPublicUser(user);
};

export const updateUserRole = async (userId, body, actingAdminId) => {
  assertValidObjectId(userId, 'user');
  const { role } = validateRoleUpdateInput(body);

  if (String(userId) === String(actingAdminId)) {
    throw new AppError('You cannot change your own role.', 400);
  }

  const user = await User.findById(userId);

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (normalizeRole(user) === role) {
    return toPublicUser(user);
  }

  user.role = role;
  await user.save();

  // Keep assignments consistent with the account's new role.
  if (role !== ROLES.USER) {
    await deactivateAssignmentsByUser(user._id);
  }

  if (role !== ROLES.TRAINER) {
    await deactivateAssignmentsByTrainer(user._id);
  }

  return toPublicUser(user);
};

export const listTrainers = async (query = {}) => {
  const filters = validateAdminListQuery(query);
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20, maxLimit: 100 });
  const filter = buildStatusSearchFilter({ role: ROLES.TRAINER }, filters);

  const [trainers, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  const counts = await getTrainerAssignedCounts(trainers.map((trainer) => trainer._id));

  return {
    trainers: trainers.map((trainer) => ({
      ...toPublicUser(trainer),
      assignedUsersCount: counts.get(String(trainer._id)) || 0,
    })),
    count: trainers.length,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getTrainerDetails = async (trainerId) => {
  assertValidObjectId(trainerId, 'trainer');

  const trainer = await User.findOne({ _id: trainerId, role: ROLES.TRAINER });

  if (!trainer) {
    throw new AppError('Trainer not found.', 404);
  }

  const counts = await getTrainerAssignedCounts([trainer._id]);

  return {
    ...toPublicUser(trainer),
    assignedUsersCount: counts.get(String(trainer._id)) || 0,
  };
};

export const createTrainer = async (body = {}) => {
  const input = validateTrainerCreateInput(body);
  const existingUser = await User.findOne({ email: input.email });

  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const hashedPassword = await bcrypt.hash(input.password, SALT_ROUNDS);

  let trainer;

  try {
    trainer = await User.create({
      name: input.name,
      email: input.email,
      password: hashedPassword,
      role: ROLES.TRAINER,
      isActive: true,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('An account with this email already exists.', 409);
    }

    throw error;
  }

  return toPublicUser(trainer);
};

export const updateTrainer = async (trainerId, body = {}) => {
  assertValidObjectId(trainerId, 'trainer');
  const updates = validateTrainerUpdateInput(body);

  const trainer = await User.findOne({ _id: trainerId, role: ROLES.TRAINER });

  if (!trainer) {
    throw new AppError('Trainer not found.', 404);
  }

  if (updates.email && updates.email !== trainer.email) {
    const emailTaken = await User.findOne({
      email: updates.email,
      _id: { $ne: trainer._id },
    });

    if (emailTaken) {
      throw new AppError('An account with this email already exists.', 409);
    }

    trainer.email = updates.email;
  }

  if (updates.name !== undefined) {
    trainer.name = updates.name;
  }

  if (updates.password !== undefined) {
    trainer.password = await bcrypt.hash(updates.password, SALT_ROUNDS);
  }

  try {
    await trainer.save();
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('An account with this email already exists.', 409);
    }

    throw error;
  }

  return toPublicUser(trainer);
};

export const updateTrainerStatus = async (trainerId, body) => {
  assertValidObjectId(trainerId, 'trainer');
  const { isActive } = validateStatusUpdateInput(body);

  const trainer = await User.findOne({ _id: trainerId, role: ROLES.TRAINER });

  if (!trainer) {
    throw new AppError('Trainer not found.', 404);
  }

  trainer.isActive = isActive;
  await trainer.save();

  // Inactive trainers must not keep active assignments.
  if (!isActive) {
    await deactivateAssignmentsByTrainer(trainer._id);
  }

  return toPublicUser(trainer);
};
