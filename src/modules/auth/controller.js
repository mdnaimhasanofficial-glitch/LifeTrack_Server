import { sendSuccess } from '../../utils/response.js';
import { toPublicUser } from '../user/service.js';
import { loginUser, registerUser } from './service.js';
import { validateLoginInput, validateRegisterInput } from './validation.js';

export const register = async (request, response) => {
  const input = validateRegisterInput(request.body);
  const result = await registerUser(input);

  return sendSuccess(response, {
    statusCode: 201,
    message: 'Account created successfully.',
    data: result,
  });
};

export const login = async (request, response) => {
  const input = validateLoginInput(request.body);
  const result = await loginUser(input);

  return sendSuccess(response, {
    message: 'Logged in successfully.',
    data: result,
  });
};

export const getMe = async (request, response) => {
  return sendSuccess(response, {
    message: 'Current user fetched successfully.',
    data: { user: toPublicUser(request.user) },
  });
};

export const logout = async (request, response) => {
  // JWTs are stateless. The client removes its token; nothing is revoked here.
  return sendSuccess(response, {
    message: 'Logged out successfully.',
    data: null,
  });
};
