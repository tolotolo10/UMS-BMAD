import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import type { AuthToken } from '@ums-login/shared';

/**
 * Generate a JWT token for authenticated user
 * @param userId - User's unique identifier
 * @param email - User's email address
 * @returns AuthToken object with token and metadata
 */
export function generateToken(userId: string, email: string): AuthToken {
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 24); // 24 hours from now

  const payload = {
    userId,
    email,
    expiresAt: expiresAt.toISOString(),
    issuedBy: 'keycloak',
  };

  const token = jwt.sign(payload, config.JWT_SECRET, {
    expiresIn: '24h',
    subject: userId,
  });

  return {
    token,
    userId,
    email,
    expiresAt,
    issuedBy: 'keycloak',
  };
}
