import { sendSuccess } from '../../utils/response.js';
import { assertValidObjectId } from '../../utils/object-id.js';
import {
  createExercise,
  deleteExercise,
  getExerciseHistory,
  getTodayExercise,
  updateExercise,
} from './service.js';
import { validateExerciseCreate, validateExerciseUpdate } from './validation.js';

export const addExercise = async (request, response) => {
  const input = validateExerciseCreate(request.body);
  const record = await createExercise(request.user._id, input);

  return sendSuccess(response, {
    statusCode: 201,
    message: 'Exercise added successfully.',
    data: { record },
  });
};

export const getExercises = async (request, response) => {
  const history = await getExerciseHistory(request.user._id, request.query);

  return sendSuccess(response, {
    message: 'Exercise records fetched successfully.',
    data: history,
  });
};

export const getToday = async (request, response) => {
  const summary = await getTodayExercise(request.user._id);

  return sendSuccess(response, {
    message: "Today's exercise fetched successfully.",
    data: summary,
  });
};

export const getHistory = async (request, response) => {
  const history = await getExerciseHistory(request.user._id, request.query);

  return sendSuccess(response, {
    message: 'Exercise history fetched successfully.',
    data: history,
  });
};

export const update = async (request, response) => {
  assertValidObjectId(request.params.id, 'exercise record');
  const updates = validateExerciseUpdate(request.body);
  const record = await updateExercise(request.user._id, request.params.id, updates);

  return sendSuccess(response, {
    message: 'Exercise record updated successfully.',
    data: { record },
  });
};

export const remove = async (request, response) => {
  assertValidObjectId(request.params.id, 'exercise record');
  const deleted = await deleteExercise(request.user._id, request.params.id);

  return sendSuccess(response, {
    message: 'Exercise record deleted successfully.',
    data: deleted,
  });
};
