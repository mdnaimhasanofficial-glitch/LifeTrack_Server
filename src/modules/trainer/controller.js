import { sendSuccess } from '../../utils/response.js';
import {
  getAssignedUserExercises,
  getAssignedUserProfile,
  getTrainerDashboard,
  listAssignedUsers,
} from './service.js';

export const getDashboard = async (request, response) => {
  const dashboard = await getTrainerDashboard(request.user);

  return sendSuccess(response, {
    message: 'Trainer dashboard fetched successfully.',
    data: dashboard,
  });
};

export const getUsers = async (request, response) => {
  const result = await listAssignedUsers(request.user, request.query);

  return sendSuccess(response, {
    message: 'Assigned users fetched successfully.',
    data: result,
  });
};

export const getUser = async (request, response) => {
  const result = await getAssignedUserProfile(request.user, request.params.id);

  return sendSuccess(response, {
    message: 'Assigned user fetched successfully.',
    data: result,
  });
};

export const getUserExercises = async (request, response) => {
  const result = await getAssignedUserExercises(
    request.user,
    request.params.id,
    request.query
  );

  return sendSuccess(response, {
    message: 'User exercise records fetched successfully.',
    data: result,
  });
};
