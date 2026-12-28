import { sendSuccess } from '../../utils/response.js';
import {
  createTrainer,
  getAdminOverview,
  getTrainerDetails,
  getUserDetails,
  listTrainers,
  listUsers,
  updateTrainer,
  updateTrainerStatus,
  updateUserRole,
  updateUserStatus,
} from './service.js';

export const getOverview = async (request, response) => {
  const overview = await getAdminOverview();

  return sendSuccess(response, {
    message: 'Admin overview fetched successfully.',
    data: overview,
  });
};

export const getUsers = async (request, response) => {
  const result = await listUsers(request.query);

  return sendSuccess(response, {
    message: 'Users fetched successfully.',
    data: result,
  });
};

export const getUser = async (request, response) => {
  const result = await getUserDetails(request.params.id);

  return sendSuccess(response, {
    message: 'User details fetched successfully.',
    data: result,
  });
};

export const updateUserStatusController = async (request, response) => {
  const user = await updateUserStatus(
    request.params.id,
    request.body,
    request.user._id
  );

  return sendSuccess(response, {
    message: user.isActive ? 'User activated successfully.' : 'User deactivated successfully.',
    data: { user },
  });
};

export const updateUserRoleController = async (request, response) => {
  const user = await updateUserRole(request.params.id, request.body, request.user._id);

  return sendSuccess(response, {
    message: 'User role updated successfully.',
    data: { user },
  });
};

export const getTrainers = async (request, response) => {
  const result = await listTrainers(request.query);

  return sendSuccess(response, {
    message: 'Trainers fetched successfully.',
    data: result,
  });
};

export const getTrainer = async (request, response) => {
  const trainer = await getTrainerDetails(request.params.id);

  return sendSuccess(response, {
    message: 'Trainer fetched successfully.',
    data: { trainer },
  });
};

export const createTrainerController = async (request, response) => {
  const trainer = await createTrainer(request.body);

  return sendSuccess(response, {
    statusCode: 201,
    message: 'Trainer account created successfully.',
    data: { trainer },
  });
};

export const updateTrainerController = async (request, response) => {
  const trainer = await updateTrainer(request.params.id, request.body);

  return sendSuccess(response, {
    message: 'Trainer updated successfully.',
    data: { trainer },
  });
};

export const updateTrainerStatusController = async (request, response) => {
  const trainer = await updateTrainerStatus(request.params.id, request.body);

  return sendSuccess(response, {
    message: trainer.isActive
      ? 'Trainer activated successfully.'
      : 'Trainer deactivated successfully.',
    data: { trainer },
  });
};
