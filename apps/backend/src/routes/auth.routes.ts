import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validation.middleware';
import { validateToken } from '../middleware/auth.middleware';
import { authService } from '../services/AuthService';
import type { RegisterRequest, LoginRequest } from '@ums-login/shared';
import { config } from '../config/env';

const router = Router();

/**
 * POST /register
 * Register a new user account
 *
 * Validation:
 * - email: valid email format, normalized
 * - password: minimum 8 characters
 */
router.post(
  '/register',
  [
    body('email').trim().isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }),
    validate,
  ],
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body as RegisterRequest;

      // Register user via AuthService
      const result = await authService.registerUser(email, password);

      // Set httpOnly cookie with auth_token
      res.cookie('auth_token', result.token, {
        httpOnly: true,
        secure: config.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
      });

      // Return success response with 201 status
      res.status(201).json({
        success: true,
        message: 'Account created successfully',
        user: {
          id: result.user.id,
          email: result.user.email,
        },
      });
    } catch (error) {
      // Pass error to error handler middleware
      next(error);
    }
  }
);

/**
 * POST /login
 * Authenticate an existing user
 *
 * Validation:
 * - email: valid email format, normalized
 * - password: must exist
 */
router.post(
  '/login',
  [
    body('email').trim().isEmail().normalizeEmail(),
    body('password').exists(),
    validate,
  ],
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body as LoginRequest;

      // Login user via AuthService
      const result = await authService.loginUser(email, password);

      // Set httpOnly cookie with auth_token
      res.cookie('auth_token', result.token, {
        httpOnly: true,
        secure: config.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
      });

      // Return success response with 200 status
      res.status(200).json({
        success: true,
        message: 'Login successful',
        user: {
          id: result.user.id,
          email: result.user.email,
        },
      });
    } catch (error) {
      // Pass error to error handler middleware
      next(error);
    }
  }
);

/**
 * GET /success
 * Protected route that requires valid authentication token
 * Returns success message and user email from token
 */
router.get(
  '/success',
  validateToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // User is guaranteed to exist here because validateToken middleware ran
      res.status(200).json({
        success: true,
        user: {
          email: req.user!.email,
        },
      });
    } catch (error) {
      // Pass error to error handler middleware
      next(error);
    }
  }
);

export default router;
