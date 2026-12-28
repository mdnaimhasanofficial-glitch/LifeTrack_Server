import { sendSuccess } from '../../utils/response.js';
import { createFeedback, getFeedbackById, listFeedback } from './service.js';

export const list = async (request, response) => {
  const result = await listFeedback(request.user, request.query);

  return sendSuccess(response, {
    message: 'Feedback fetched successfully.',
    data: result,
  });
};

export const getOne = async (request, response) => {
  const feedback = await getFeedbackById(request.user, request.params.id);

  return sendSuccess(response, {
    message: 'Feedback fetched successfully.',
    data: { feedback },
  });
};

export const create = async (request, response) => {
  const feedback = await createFeedback(request.user, request.body);

  return sendSuccess(response, {
    statusCode: 201,
    message: 'Feedback sent successfully.',
    data: { feedback },
  });
};
