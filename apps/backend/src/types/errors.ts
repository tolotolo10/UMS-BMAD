/**
 * Custom Error Classes
 * Provides standardized error types for consistent error handling across the application
 */

/**
 * UnauthorizedError
 * Thrown when authentication is required but not provided or invalid
 * Maps to HTTP 401 status code
 */
export class UnauthorizedError extends Error {
  statusCode = 401;
  code = 'UNAUTHORIZED';

  constructor(message = 'Authentication required') {
    super(message);
    this.name = 'UnauthorizedError';
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * InvalidCredentialsError
 * Thrown when login credentials are incorrect
 * Maps to HTTP 401 status code
 */
export class InvalidCredentialsError extends Error {
  statusCode = 401;
  code = 'INVALID_CREDENTIALS';

  constructor(message = 'Invalid email or password') {
    super(message);
    this.name = 'InvalidCredentialsError';
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * UserNotFoundError
 * Thrown when a user lookup fails
 * Maps to HTTP 404 status code
 */
export class UserNotFoundError extends Error {
  statusCode = 404;
  code = 'USER_NOT_FOUND';

  constructor(message = 'User not found') {
    super(message);
    this.name = 'UserNotFoundError';
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * UserExistsError
 * Thrown when attempting to register a user that already exists
 * Maps to HTTP 409 status code
 */
export class UserExistsError extends Error {
  statusCode = 409;
  code = 'USER_EXISTS';

  constructor(message = 'User already exists') {
    super(message);
    this.name = 'UserExistsError';
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * NetworkError
 * Thrown when external service calls fail (e.g., Keycloak)
 * Maps to HTTP 500 status code
 */
export class NetworkError extends Error {
  statusCode = 500;
  code = 'NETWORK_ERROR';

  constructor(message = 'Network error - please try again') {
    super(message);
    this.name = 'NetworkError';
    Error.captureStackTrace(this, this.constructor);
  }
}
