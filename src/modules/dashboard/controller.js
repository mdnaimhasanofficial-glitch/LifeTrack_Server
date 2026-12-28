import { sendSuccess } from '../../utils/response.js';
import { getDashboardData } from './service.js';

export const getDashboard = async (request, response) => {
  const dashboard = await getDashboardData(request.user);

  return sendSuccess(response, {
    message: 'Dashboard data fetched successfully.',
    data: dashboard,
  });
};
