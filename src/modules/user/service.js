import axios from 'axios';
import User from './model.js';
import TrainerAssignment from '../trainer-assignment/model.js';
import { AppError } from '../../utils/app-error.js';
import { isAccountActive, normalizeRole, ROLES } from '../../utils/roles.js';
import { toMiniUser } from '../../utils/serializers.js';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const IMGBB_UPLOAD_URL = 'https://api.imgbb.com/1/upload';

/**
 * Return only fields that are safe to send to the client.
 */
export const toPublicUser = (user) => {
  const source = typeof user.toObject === 'function' ? user.toObject() : user;

  return {
    id: String(source._id ?? source.id),
    name: source.name,
    email: source.email,
    role: normalizeRole(source),
    profileImage: source.profileImage || '',
    waterGoal: source.waterGoal,
    isActive: isAccountActive(source),
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
  };
};

/**
 * Return the active trainer assigned to a user, if any.
 * Only an active assignment with an active trainer grants visibility.
 */
export const getAssignedTrainer = async (userId) => {
  const assignment = await TrainerAssignment.findOne({
    user: userId,
    status: 'active',
  }).populate('trainer', 'name email profileImage role isActive');

  if (
    !assignment ||
    !assignment.trainer ||
    normalizeRole(assignment.trainer) !== ROLES.TRAINER ||
    !isAccountActive(assignment.trainer)
  ) {
    return { trainer: null, assignedAt: null };
  }

  return {
    trainer: toMiniUser(assignment.trainer),
    assignedAt: assignment.assignedAt,
  };
};

export const getProfile = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  return toPublicUser(user);
};

export const updateProfile = async (userId, updates) => {
  const user = await User.findByIdAndUpdate(userId, updates, {
    returnDocument: 'after',
    runValidators: true,
  });

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  return toPublicUser(user);
};

export const uploadProfileImage = async (userId, file) => {
  if (!file) {
    throw new AppError('Please select an image to upload.', 400);
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    throw new AppError('Only JPG, PNG, and WebP images are allowed.', 400);
  }

  // Keep compatibility with both the existing env name and the requested alias.
  const imgbbApiKey = process.env.IMGBB_API_KEY || process.env.IMGBB_API;

  if (!imgbbApiKey) {
    throw new AppError('Image upload is not configured on the server.', 500);
  }

  let imageUrl;

  try {
    const formBody = new URLSearchParams();
    formBody.append('image', file.buffer.toString('base64'));

    const response = await axios.post(IMGBB_UPLOAD_URL, formBody.toString(), {
      params: { key: imgbbApiKey },
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 30000,
    });

    imageUrl = response.data?.data?.url;

    if (!imageUrl) {
      throw new Error('ImgBB did not return an image URL.');
    }
  } catch (error) {
    const providerMessage = error.response?.data?.error?.message || error.message;
    console.error(`ImgBB upload failed: ${providerMessage}`);
    throw new AppError('Image upload failed. Please try again later.', 502);
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { profileImage: imageUrl },
    { returnDocument: 'after', runValidators: true }
  );

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  return toPublicUser(user);
};
