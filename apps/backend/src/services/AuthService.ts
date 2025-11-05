/**
 * AuthService
 * Business logic layer for authentication operations
 * Orchestrates user registration and authentication flows
 */

import type { User } from '@ums-login/shared';
import { KeycloakService, keycloakService } from './KeycloakService';
import { generateToken } from '../utils/tokenGenerator';
import { logger } from '../config/logger';

export class AuthService {
  private keycloakService: KeycloakService;

  constructor(keycloakServiceInstance?: KeycloakService) {
    // Allow dependency injection for testing, default to singleton
    this.keycloakService = keycloakServiceInstance || keycloakService;
  }

  /**
   * Register a new user
   * @param email - User's email address
   * @param password - User's password
   * @returns Object containing user details and authentication token
   * @throws Error with code USER_EXISTS if user already exists
   * @throws Error with code REGISTRATION_FAILED for other failures
   */
  async registerUser(email: string, password: string): Promise<{ user: User; token: string }> {
    try {
      logger.info({ email }, 'Starting user registration');

      // Create user in Keycloak (includes check for existing user)
      const user = await this.keycloakService.createUser(email, password);

      // Generate JWT token for the new user
      const authToken = generateToken(user.id, user.email);

      logger.info({ userId: user.id, email: user.email }, 'User registration completed successfully');

      return {
        user,
        token: authToken.token,
      };
    } catch (error: any) {
      logger.error({ email, error: error.message, code: error.code }, 'User registration failed');

      // Re-throw the error - it's already normalized by KeycloakService
      // Error codes: USER_EXISTS, INVALID_EMAIL, NETWORK_ERROR, INTERNAL_ERROR
      throw error;
    }
  }

  /**
   * Login an existing user
   * @param email - User's email address
   * @param password - User's password
   * @returns Object containing user details and authentication token
   * @throws Error with code INVALID_CREDENTIALS if credentials are invalid
   * @throws Error with code USER_NOT_FOUND if user doesn't exist
   */
  async loginUser(email: string, password: string): Promise<{ user: User; token: string }> {
    try {
      logger.info({ email }, 'Starting user login');

      // Authenticate user via Keycloak
      const keycloakToken = await this.keycloakService.authenticateUser(email, password);

      // Build User object from Keycloak token data
      const user: User = {
        id: keycloakToken.userId,
        email: keycloakToken.email,
        createdAt: new Date(), // We don't have createdAt from token, using current date
        provider: 'keycloak',
      };

      // Generate JWT token for the user
      const authToken = generateToken(user.id, user.email);

      logger.info({ userId: user.id, email: user.email }, 'User login completed successfully');

      return {
        user,
        token: authToken.token,
      };
    } catch (error: any) {
      logger.error({ email, error: error.message, code: error.code }, 'User login failed');

      // Re-throw the error - it's already normalized by KeycloakService
      // Error codes: INVALID_CREDENTIALS (401), USER_NOT_FOUND (404), NETWORK_ERROR
      throw error;
    }
  }
}

// Export singleton instance
export const authService = new AuthService();
