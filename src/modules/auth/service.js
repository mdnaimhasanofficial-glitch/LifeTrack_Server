import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../user/model.js';
import { toPublicUser } from '../user/service.js';
import { AppError } from '../../utils/app-error.js';
import { isAccountActive, ROLES } from '../../utils/roles.js';

const SALT_ROUNDS = 10;

const generateToken = (userId) => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new AppError('Authentication service is not configured.', 500);
  }

  return jwt.sign({ userId: String(userId) }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

export const registerUser = async ({ name, email, password }) => {
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  let user;

  try {
    // Public registration always creates an active regular user account.
    user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: ROLES.USER,
      isActive: true,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('An account with this email already exists.', 409);
    }

    throw error;
  }

  const token = generateToken(user._id);

  return { token, user: toPublicUser(user) };
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!isAccountActive(user)) {
    throw new AppError(
      'Your account has been deactivated. Please contact an administrator.',
      403
    );
  }

  const token = generateToken(user._id);

  return { token, user: toPublicUser(user) };
};
