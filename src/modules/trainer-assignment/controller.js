import { sendSuccess } from '../../utils/response.js';
import {
  assignTrainerToUser,
  deactivateAssignment,
  getAssignments,
} from './service.js';

export const listAssignments = async (request, response) => {
  const result = await getAssignments(request.query);

  return sendSuccess(response, {
    message: 'Trainer assignments fetched successfully.',
    data: result,
  });
};

export const createAssignment = async (request, response) => {
  const result = await assignTrainerToUser(request.body);

  return sendSuccess(response, {
    statusCode: 201,
    message: result.changed
      ? 'Trainer changed successfully.'
      : 'Trainer assigned successfully.',
    data: {
      assignment: result.assignment,
      changed: result.changed,
    },
  });
};

export const deactivate = async (request, response) => {
  const assignment = await deactivateAssignment(request.params.id);

  return sendSuccess(response, {
    message: 'Trainer assignment deactivated successfully.',
    data: { assignment },
  });
};
