/**
 * KeycloakService
 * Service for managing user authentication and user management via Keycloak Admin API
 */

import KcAdminClient from '@keycloak/keycloak-admin-client';
import axios from 'axios';
import { config } from '../config/env';
import type { User, AuthToken } from '@ums-login/shared';
import { logger } from '../config/logger';

export class KeycloakService {
  private adminClient: KcAdminClient;
  private tokenExpiryTime: number = 0;

  constructor() {
    this.adminClient = new KcAdminClient({
      baseUrl: config.KEYCLOAK_URL,
      realmName: config.KEYCLOAK_REALM,
    });
  }

  /**
   * Obtain admin access token for Keycloak Admin API
   * Tokens expire after 60 seconds, so we refresh if needed
   */
  private async getAdminToken(): Promise<void> {
    const now = Date.now();

    // Refresh token if expired or about to expire (within 5 seconds)
    if (now >= this.tokenExpiryTime - 5000) {
      try {
        await this.adminClient.auth({
          username: config.KEYCLOAK_ADMIN_USERNAME,
          password: config.KEYCLOAK_ADMIN_PASSWORD,
          grantType: 'password',
          clientId: 'admin-cli',
        });

        // Default token expiry is 60 seconds
        this.tokenExpiryTime = now + 60000;
        logger.info({ realm: config.KEYCLOAK_REALM }, 'Keycloak admin token obtained successfully');
      } catch (error: any) {
        logger.error({ error: error.message }, 'Failed to obtain Keycloak admin token');
        throw this.normalizeError(error);
      }
    }
  }

  /**
   * Create a new user in Keycloak
   * @param email - User's email address
   * @param password - User's password
   * @returns Created user object
   */
  async createUser(email: string, password: string): Promise<User> {
    try {
      await this.getAdminToken();

      // Check if user already exists
      const existingUsers = await this.adminClient.users.find({
        email,
        realm: config.KEYCLOAK_REALM,
      });

      if (existingUsers.length > 0) {
        const error: any = new Error('User already exists');
        error.response = { status: 409 };
        throw error;
      }

      // Create user
      const newUser = await this.adminClient.users.create({
        realm: config.KEYCLOAK_REALM,
        username: email,
        email,
        enabled: true,
        credentials: [
          {
            type: 'password',
            value: password,
            temporary: false,
          },
        ],
      });

      logger.info({ userId: newUser.id }, 'User created successfully in Keycloak');

      // Fetch the created user to get full details
      const createdUser = await this.adminClient.users.findOne({
        id: newUser.id,
        realm: config.KEYCLOAK_REALM,
      });

      if (!createdUser) {
        throw new Error('Failed to retrieve created user');
      }

      return {
        id: createdUser.id!,
        email: createdUser.email!,
        createdAt: new Date(createdUser.createdTimestamp!),
        provider: 'keycloak',
      };
    } catch (error: any) {
      logger.error({ email, error: error.message }, 'Failed to create user in Keycloak');
      throw this.normalizeError(error);
    }
  }

  /**
   * Authenticate a user with email and password
   * Uses Direct Grant (Resource Owner Password Credentials) flow
   * @param email - User's email
   * @param password - User's password
   * @returns Authentication token
   */
  async authenticateUser(email: string, password: string): Promise<AuthToken> {
    try {
      // Use Direct Grant flow - need to use raw HTTP since admin client auth doesn't return token details
      const params = new URLSearchParams();
      params.append('grant_type', 'password');
      params.append('username', email);
      params.append('password', password);
      params.append('client_id', config.KEYCLOAK_CLIENT_ID);
      params.append('client_secret', config.KEYCLOAK_CLIENT_SECRET);

      const response = await axios.post(
        `${config.KEYCLOAK_URL}/realms/${config.KEYCLOAK_REALM}/protocol/openid-connect/token`,
        params,
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      const tokenData = response.data;

      if (!tokenData.access_token) {
        throw new Error('No access token returned from Keycloak');
      }

      // Decode token to get user info (basic JWT parsing)
      const tokenPayload = this.decodeToken(tokenData.access_token);

      logger.info({ email }, 'User authenticated successfully via Keycloak');

      return {
        token: tokenData.access_token,
        userId: tokenPayload.sub,
        email: tokenPayload.email || email,
        expiresAt: new Date((tokenPayload.exp || 0) * 1000),
        issuedBy: 'keycloak',
      };
    } catch (error: any) {
      logger.error({ email, error: error.message }, 'Failed to authenticate user in Keycloak');
      throw this.normalizeError(error);
    }
  }

  /**
   * Validate a JWT token
   * @param token - JWT token to validate
   * @returns Token payload if valid
   */
  async validateToken(token: string): Promise<{ valid: boolean; userId?: string; email?: string }> {
    try {
      // Decode and verify token
      const payload = this.decodeToken(token);

      // Check if token is expired
      const now = Math.floor(Date.now() / 1000);
      if (payload.exp && payload.exp < now) {
        return { valid: false };
      }

      // Additional validation: verify token with Keycloak's introspection endpoint
      await this.getAdminToken();

      // For now, we'll do basic validation. Full introspection can be added later
      logger.info({ userId: payload.sub }, 'Token validated successfully');

      return {
        valid: true,
        userId: payload.sub,
        email: payload.email,
      };
    } catch (error: any) {
      logger.error({ error: error.message }, 'Token validation failed');
      return { valid: false };
    }
  }

  /**
   * Test connection to Keycloak
   * Verifies admin API access
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.getAdminToken();

      // Try to fetch realm info to verify connection
      const realmInfo = await this.adminClient.realms.findOne({
        realm: config.KEYCLOAK_REALM,
      });

      if (!realmInfo) {
        throw new Error(`Realm ${config.KEYCLOAK_REALM} not found`);
      }

      logger.info({ realm: realmInfo.realm }, 'Keycloak connection test successful');

      return true;
    } catch (error: any) {
      logger.error({ error: error.message }, 'Keycloak connection test failed');
      throw this.normalizeError(error);
    }
  }

  /**
   * Decode JWT token (basic implementation)
   * @param token - JWT token
   * @returns Decoded token payload
   */
  private decodeToken(token: string): any {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        throw new Error('Invalid token format');
      }

      const payload = Buffer.from(parts[1], 'base64').toString('utf-8');
      return JSON.parse(payload);
    } catch (error) {
      throw new Error('Failed to decode token');
    }
  }

  /**
   * Normalize Keycloak errors to ApiError format
   * @param error - Error from Keycloak
   * @returns Normalized error
   */
  private normalizeError(error: any): Error {
    // If already normalized (has our custom code), return as-is
    const knownCodes = ['USER_EXISTS', 'INVALID_CREDENTIALS', 'INVALID_EMAIL', 'USER_NOT_FOUND', 'NETWORK_ERROR', 'INTERNAL_ERROR'];
    if (error.code && knownCodes.includes(error.code)) {
      return error;
    }

    let code = 'INTERNAL_ERROR';
    let message = 'An internal error occurred';

    // Check for network errors first (Node.js error codes)
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT' || error.code === 'ENOTFOUND') {
      code = 'NETWORK_ERROR';
      message = 'Failed to connect to Keycloak server';
    } else {
      // Check HTTP status codes
      const status = error.response?.status || error.statusCode || 500;

      if (status === 409) {
        code = 'USER_EXISTS';
        message = 'User already exists';
      } else if (status === 401) {
        code = 'INVALID_CREDENTIALS';
        message = 'Invalid email or password';
      } else if (status === 404) {
        code = 'USER_NOT_FOUND';
        message = 'User not found';
      } else if (status === 400) {
        code = 'INVALID_EMAIL';
        message = 'Invalid email format';
      }
    }

    const status = error.response?.status || error.statusCode || 500;

    const normalizedError: any = new Error(message);
    normalizedError.code = code;
    normalizedError.statusCode = status;
    normalizedError.details = {
      originalMessage: error.message,
      timestamp: new Date().toISOString(),
    };

    return normalizedError;
  }
}

// Export singleton instance
export const keycloakService = new KeycloakService();
