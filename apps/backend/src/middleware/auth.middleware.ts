/**
 * Authentication Middleware
 * Validates JWT tokens from httpOnly cookies and protects routes
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { UnauthorizedError } from '../types/errors';
import type { AuthToken } from '@ums-login/shared';

/**
 * Middleware to validate JWT token from httpOnly cookie
 * Extracts token, verifies signature and expiration, attaches user to request
 *
 * @throws {UnauthorizedError} If token is missing, invalid, or expired
 */
export const validateToken = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  try {
    // Extract token from httpOnly cookie
    const token = req.cookies.auth_token;

    // Check if token exists
    if (!token) {
      throw new UnauthorizedError('Authentication required');
    }

    // Verify JWT signature and decode payload
    let decoded: AuthToken;
    try {
      decoded = jwt.verify(token, config.JWT_SECRET) as AuthToken;
    } catch (jwtError) {
      throw new UnauthorizedError('Invalid token');
    }

    // Validate required fields in token payload
    if (!decoded.userId || !decoded.email) {
      throw new UnauthorizedError('Invalid token');
    }

    // Check token expiration
    const expiresAt = new Date(decoded.expiresAt);
    const now = new Date();

    if (expiresAt < now) {
      throw new UnauthorizedError('Token expired');
    }

    // Attach user information to request for downstream handlers
    req.user = {
      id: decoded.userId,
      email: decoded.email,
    };

    // Token is valid, continue to route handler
    next();
  } catch (error) {
    // Pass error to error handler middleware
    next(error);
  }
};
