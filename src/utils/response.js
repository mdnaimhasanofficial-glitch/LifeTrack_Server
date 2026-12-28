/**
 * Send a consistent success response.
 */
export const sendSuccess = (
  response,
  { statusCode = 200, message = 'Request successful', data = null } = {}
) => {
  return response.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

/**
 * Send a consistent error response.
 * Optional fields are only included when they are provided.
 */
export const sendError = (
  response,
  { statusCode = 500, message = 'Internal server error', errors = null, data } = {}
) => {
  const responseBody = {
    success: false,
    message,
  };

  if (errors !== null) {
    responseBody.errors = errors;
  }

  if (data !== undefined) {
    responseBody.data = data;
  }

  return response.status(statusCode).json(responseBody);
};
