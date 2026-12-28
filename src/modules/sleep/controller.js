import { sendSuccess } from '../../utils/response.js';
import { assertValidObjectId } from '../../utils/object-id.js';
import {
  createSleep,
  deleteSleep,
  getLatestSleep,
  getSleepHistory,
  updateSleep,
} from './service.js';
import { validateSleepCreate, validateSleepUpdate } from './validation.js';

export const addSleep = async (request, response) => {
  const input = validateSleepCreate(request.body);
  const record = await createSleep(request.user._id, input);

  return sendSuccess(response, {
    statusCode: 201,
    message: 'Sleep log saved successfully.',
    data: { record },
  });
};

export const getSleepRecords = async (request, response) => {
  const history = await getSleepHistory(request.user._id, request.query);

  return sendSuccess(response, {
    message: 'Sleep records fetched successfully.',
    data: history,
  });
};

export const getLatest = async (request, response) => {
  const record = await getLatestSleep(request.user._id);

  return sendSuccess(response, {
    message: 'Latest sleep record fetched successfully.',
    data: { record },
  });
};

export const getHistory = async (request, response) => {
  const history = await getSleepHistory(request.user._id, request.query);

  return sendSuccess(response, {
    message: 'Sleep history fetched successfully.',
    data: history,
  });
};

export const update = async (request, response) => {
  assertValidObjectId(request.params.id, 'sleep record');
  const updates = validateSleepUpdate(request.body);
  const record = await updateSleep(request.user._id, request.params.id, updates);

  return sendSuccess(response, {
    message: 'Sleep record updated successfully.',
    data: { record },
  });
};

export const remove = async (request, response) => {
  assertValidObjectId(request.params.id, 'sleep record');
  const deleted = await deleteSleep(request.user._id, request.params.id);

  return sendSuccess(response, {
    message: 'Sleep record deleted successfully.',
    data: deleted,
  });
};
