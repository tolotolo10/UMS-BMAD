import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../config/logger';

/**
 * 404 Not Found handler for unhandled routes
 */
export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
      timestamp: new Date().toISOString(),
    },
  });
};

/**
 * Global error handler middleware
 * Normalizes all errors to consistent ApiError format with proper status codes
 * Generates unique requestId for error tracking
 */
export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  // Generate unique requestId for error tracking
  const requestId = uuidv4();

  // Default error response
  let statusCode = 500;
  let errorCode = 'INTERNAL_ERROR';
  let errorMessage = 'An unexpected error occurred';

  // Map error codes to HTTP status codes
  if (err.code) {
    switch (err.code) {
      case 'UNAUTHORIZED':
        statusCode = 401;
        errorCode = 'UNAUTHORIZED';
        errorMessage = err.message || 'Authentication required';
        break;
      case 'USER_EXISTS':
        statusCode = 409;
        errorCode = 'USER_EXISTS';
        errorMessage = 'User already exists';
        break;
      case 'INVALID_CREDENTIALS':
        statusCode = 401;
        errorCode = 'INVALID_CREDENTIALS';
        errorMessage = 'Invalid email or password';
        break;
      case 'USER_NOT_FOUND':
        statusCode = 404;
        errorCode = 'USER_NOT_FOUND';
        errorMessage = 'User not found';
        break;
      case 'INVALID_EMAIL':
        statusCode = 400;
        errorCode = 'INVALID_EMAIL';
        errorMessage = 'Invalid email format';
        break;
      case 'INVALID_PASSWORD':
        statusCode = 400;
        errorCode = 'INVALID_PASSWORD';
        errorMessage = 'Password must be at least 8 characters';
        break;
      case 'NETWORK_ERROR':
        statusCode = 500;
        errorCode = 'NETWORK_ERROR';
        errorMessage = 'Network error - please try again';
        break;
      case 'REGISTRATION_FAILED':
        statusCode = 500;
        errorCode = 'REGISTRATION_FAILED';
        errorMessage = 'Registration failed - please try again';
        break;
      default:
        // Use error message if provided
        if (err.message) {
          errorMessage = err.message;
        }
        if (err.statusCode) {
          statusCode = err.statusCode;
        }
    }
  }

  // Log error details (never log passwords or tokens)
  const logData: any = {
    requestId,
    error: err.message,
    code: err.code || 'UNKNOWN',
    statusCode,
    method: req.method,
    path: req.path,
  };

  // Only include stack trace in development
  if (process.env.NODE_ENV !== 'production') {
    logData.stack = err.stack;
  }

  logger.error(logData, 'Request error occurred');

  // Return normalized error response (never leak sensitive info in production)
  res.status(statusCode).json({
    success: false,
    error: {
      code: errorCode,
      message: errorMessage,
      timestamp: new Date().toISOString(),
      requestId,
    },
  });
};
