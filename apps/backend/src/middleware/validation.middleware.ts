import { Request, Response, NextFunction } from 'express';
import { validationResult, FieldValidationError } from 'express-validator';

/**
 * Validation middleware that checks express-validator results
 * If validation errors exist, return 400 with error details
 */
export const validate = (req: Request, res: Response, next: NextFunction): void => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const firstError = errors.array()[0] as FieldValidationError;

    // Determine error code based on field
    let errorCode = 'VALIDATION_ERROR';
    let errorMessage = firstError.msg as string;

    if (firstError.type === 'field' && firstError.path === 'email') {
      errorCode = 'INVALID_EMAIL';
      errorMessage = 'Invalid email format';
    } else if (firstError.type === 'field' && firstError.path === 'password') {
      errorCode = 'INVALID_PASSWORD';
      errorMessage = 'Password must be at least 8 characters';
    }

    res.status(400).json({
      success: false,
      error: {
        code: errorCode,
        message: errorMessage,
        timestamp: new Date().toISOString(),
      },
    });
    return;
  }

  next();
};
