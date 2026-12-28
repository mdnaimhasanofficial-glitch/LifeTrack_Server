/**
 * Error type for expected application errors (validation, auth, not found).
 * Optional `errors` can hold field-level details for the client.
 */
export class AppError extends Error {
  constructor(message, statusCode = 400, errors = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;

    if (errors) {
      this.errors = errors;
    }
  }
}
