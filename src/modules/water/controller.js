import { sendSuccess } from '../../utils/response.js';
import { assertValidObjectId } from '../../utils/object-id.js';
import {
  createWater,
  deleteWater,
  getTodayWater,
  getWaterHistory,
  updateWater,
} from './service.js';
import { validateWaterCreate, validateWaterUpdate } from './validation.js';

export const addWater = async (request, response) => {
  const input = validateWaterCreate(request.body);
  const record = await createWater(request.user._id, input);

  return sendSuccess(response, {
    statusCode: 201,
    message: 'Water intake added successfully.',
    data: { record },
  });
};

export const getToday = async (request, response) => {
  const summary = await getTodayWater(request.user._id, request.user.waterGoal);

  return sendSuccess(response, {
    message: "Today's water intake fetched successfully.",
    data: summary,
  });
};

export const getHistory = async (request, response) => {
  const history = await getWaterHistory(request.user._id, request.query);

  return sendSuccess(response, {
    message: 'Water history fetched successfully.',
    data: history,
  });
};

export const update = async (request, response) => {
  assertValidObjectId(request.params.id, 'water record');
  const updates = validateWaterUpdate(request.body);
  const record = await updateWater(request.user._id, request.params.id, updates);

  return sendSuccess(response, {
    message: 'Water record updated successfully.',
    data: { record },
  });
};

export const remove = async (request, response) => {
  assertValidObjectId(request.params.id, 'water record');
  const deleted = await deleteWater(request.user._id, request.params.id);

  return sendSuccess(response, {
    message: 'Water record deleted successfully.',
    data: deleted,
  });
};
