# Error Handling Strategy

## Error Response Format

```typescript
// Standardized error format (all backend errors)
interface ApiError {
  error: {
    code: string;          // Machine-readable: USER_EXISTS, INVALID_CREDENTIALS, etc.
    message: string;       // Human-readable: "User already exists"
    details?: Record<string, any>;  // Optional debug info (not shown to user)
    timestamp: string;     // ISO 8601
    requestId: string;     // Correlation ID
  };
}
```

## Backend Error Handling

```typescript
// middleware/error.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger';
import type { ErrorResponse } from '@ums-login/shared';

// Custom error classes
export class UserExistsError extends Error {
  statusCode = 409;
  code = 'USER_EXISTS';
  constructor(email: string) {
    super('User already exists');
    this.name = 'UserExistsError';
  }
}

export class InvalidCredentialsError extends Error {
  statusCode = 401;
  code = 'INVALID_CREDENTIALS';
  constructor() {
    super('Invalid credentials');
    this.name = 'InvalidCredentialsError';
  }
}

export class UnauthorizedError extends Error {
  statusCode = 401;
  code = 'UNAUTHORIZED';
  constructor(message = 'Authentication required') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

// Error handler middleware
export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const requestId = uuidv4();

  // Log error for debugging
  logger.error({
    requestId,
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  // Determine status code and error code
  const statusCode = err.statusCode || 500;
  const errorCode = err.code || 'INTERNAL_ERROR';
  const message = err.message || 'An unexpected error occurred';

  // Build error response
  const errorResponse: ErrorResponse = {
    success: false,
    error: {
      code: errorCode,
      message: message,
      timestamp: new Date().toISOString(),
      requestId,
      // Only include details in development
      ...(process.env.NODE_ENV === 'development' && {
        details: { stack: err.stack },
      }),
    },
  };

  res.status(statusCode).json(errorResponse);
};
```

---
