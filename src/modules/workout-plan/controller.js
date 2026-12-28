import { sendSuccess } from '../../utils/response.js';
import {
  completeWorkoutPlan,
  createWorkoutPlan,
  deleteWorkoutPlan,
  getWorkoutPlanById,
  listWorkoutPlans,
  updateWorkoutPlan,
} from './service.js';

export const list = async (request, response) => {
  const result = await listWorkoutPlans(request.user, request.query);

  return sendSuccess(response, {
    message: 'Workout plans fetched successfully.',
    data: result,
  });
};

export const getOne = async (request, response) => {
  const plan = await getWorkoutPlanById(request.user, request.params.id);

  return sendSuccess(response, {
    message: 'Workout plan fetched successfully.',
    data: { plan },
  });
};

export const create = async (request, response) => {
  const plan = await createWorkoutPlan(request.user, request.body);

  return sendSuccess(response, {
    statusCode: 201,
    message: 'Workout plan created successfully.',
    data: { plan },
  });
};

export const update = async (request, response) => {
  const plan = await updateWorkoutPlan(request.user, request.params.id, request.body);

  return sendSuccess(response, {
    message: 'Workout plan updated successfully.',
    data: { plan },
  });
};

export const complete = async (request, response) => {
  const plan = await completeWorkoutPlan(request.user, request.params.id);

  return sendSuccess(response, {
    message: 'Workout plan marked as completed.',
    data: { plan },
  });
};

export const remove = async (request, response) => {
  const result = await deleteWorkoutPlan(request.user, request.params.id);

  return sendSuccess(response, {
    message: 'Workout plan deleted successfully.',
    data: result,
  });
};
