import { sendSuccess } from '../../utils/response.js';
import {
  getAssignedTrainer,
  getProfile,
  updateProfile,
  uploadProfileImage,
} from './service.js';
import { validateProfileUpdate } from './validation.js';

export const getMe = async (request, response) => {
  const user = await getProfile(request.user._id);
  return sendSuccess(response, {
    message: 'Profile fetched successfully.',
    data: { user },
  });
};

export const getMyTrainer = async (request, response) => {
  const assignment = await getAssignedTrainer(request.user._id);
  return sendSuccess(response, {
    message: 'Assigned trainer fetched successfully.',
    data: assignment,
  });
};

export const updateMe = async (request, response) => {
  const updates = validateProfileUpdate(request.body);
  const user = await updateProfile(request.user._id, updates);

  return sendSuccess(response, {
    message: 'Profile updated successfully.',
    data: { user },
  });
};

export const updateProfileImage = async (request, response) => {
  const user = await uploadProfileImage(request.user._id, request.file);

  return sendSuccess(response, {
    message: 'Profile image updated successfully.',
    data: { user },
  });
};
