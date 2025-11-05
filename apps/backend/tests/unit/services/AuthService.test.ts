/**
 * Unit tests for AuthService
 * Tests registration logic with mocked KeycloakService
 */

// Mock dependencies BEFORE imports
jest.mock('../../../src/config/env', () => ({
  config: {
    KEYCLOAK_URL: 'http://localhost:8080',
    KEYCLOAK_REALM: 'test-realm',
    KEYCLOAK_CLIENT_ID: 'test-client',
    KEYCLOAK_CLIENT_SECRET: 'test-secret',
    KEYCLOAK_ADMIN_USERNAME: 'admin',
    KEYCLOAK_ADMIN_PASSWORD: 'admin',
    JWT_SECRET: 'test-jwt-secret',
    NODE_ENV: 'test',
    CORS_ORIGIN: 'http://localhost:3000',
  },
}));
jest.mock('../../../src/services/KeycloakService');
jest.mock('../../../src/utils/tokenGenerator');
jest.mock('../../../src/config/logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
  },
}));

import { AuthService } from '../../../src/services/AuthService';
import { KeycloakService } from '../../../src/services/KeycloakService';
import * as tokenGenerator from '../../../src/utils/tokenGenerator';
import type { User } from '@ums-login/shared';

describe('AuthService', () => {
  let authService: AuthService;
  let mockKeycloakService: jest.Mocked<KeycloakService>;

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();

    // Create mock KeycloakService instance
    mockKeycloakService = {
      createUser: jest.fn(),
      authenticateUser: jest.fn(),
      validateToken: jest.fn(),
      testConnection: jest.fn(),
    } as any;

    // Instantiate AuthService with mocked dependency
    authService = new AuthService(mockKeycloakService);
  });

  describe('registerUser', () => {
    const testEmail = 'test@example.com';
    const testPassword = 'password123';
    const testUserId = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

    it('should successfully register a new user', async () => {
      // Arrange: Setup mock responses
      const mockUser: User = {
        id: testUserId,
        email: testEmail,
        createdAt: new Date(),
        provider: 'keycloak',
      };

      const mockAuthToken = {
        token: 'mock-jwt-token',
        userId: testUserId,
        email: testEmail,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        issuedBy: 'keycloak' as const,
      };

      mockKeycloakService.createUser.mockResolvedValue(mockUser);
      (tokenGenerator.generateToken as jest.Mock).mockReturnValue(mockAuthToken);

      // Act
      const result = await authService.registerUser(testEmail, testPassword);

      // Assert
      expect(result).toEqual({
        user: mockUser,
        token: mockAuthToken.token,
      });
      expect(mockKeycloakService.createUser).toHaveBeenCalledWith(testEmail, testPassword);
      expect(mockKeycloakService.createUser).toHaveBeenCalledTimes(1);
      expect(tokenGenerator.generateToken).toHaveBeenCalledWith(mockUser.id, mockUser.email);
      expect(tokenGenerator.generateToken).toHaveBeenCalledTimes(1);
    });

    it('should throw USER_EXISTS error when user already exists', async () => {
      // Arrange: Mock USER_EXISTS error from KeycloakService
      const userExistsError: any = new Error('User already exists');
      userExistsError.code = 'USER_EXISTS';
      userExistsError.statusCode = 409;

      mockKeycloakService.createUser.mockRejectedValue(userExistsError);

      // Act & Assert
      await expect(authService.registerUser(testEmail, testPassword)).rejects.toMatchObject({
        message: 'User already exists',
        code: 'USER_EXISTS',
        statusCode: 409,
      });

      expect(mockKeycloakService.createUser).toHaveBeenCalledWith(testEmail, testPassword);
      expect(tokenGenerator.generateToken).not.toHaveBeenCalled();
    });

    it('should throw INVALID_EMAIL error for invalid email format', async () => {
      // Arrange: Mock INVALID_EMAIL error from KeycloakService
      const invalidEmailError: any = new Error('Invalid email format');
      invalidEmailError.code = 'INVALID_EMAIL';
      invalidEmailError.statusCode = 400;

      mockKeycloakService.createUser.mockRejectedValue(invalidEmailError);

      // Act & Assert
      await expect(authService.registerUser('invalid-email', testPassword)).rejects.toMatchObject({
        message: 'Invalid email format',
        code: 'INVALID_EMAIL',
        statusCode: 400,
      });

      expect(tokenGenerator.generateToken).not.toHaveBeenCalled();
    });

    it('should throw NETWORK_ERROR when Keycloak is unreachable', async () => {
      // Arrange: Mock network error from KeycloakService
      const networkError: any = new Error('Failed to connect to Keycloak server');
      networkError.code = 'NETWORK_ERROR';
      networkError.statusCode = 500;

      mockKeycloakService.createUser.mockRejectedValue(networkError);

      // Act & Assert
      await expect(authService.registerUser(testEmail, testPassword)).rejects.toMatchObject({
        message: 'Failed to connect to Keycloak server',
        code: 'NETWORK_ERROR',
        statusCode: 500,
      });

      expect(mockKeycloakService.createUser).toHaveBeenCalledWith(testEmail, testPassword);
      expect(tokenGenerator.generateToken).not.toHaveBeenCalled();
    });

    it('should throw INTERNAL_ERROR for unexpected failures', async () => {
      // Arrange: Mock generic error from KeycloakService
      const genericError: any = new Error('Unexpected error');
      genericError.code = 'INTERNAL_ERROR';
      genericError.statusCode = 500;

      mockKeycloakService.createUser.mockRejectedValue(genericError);

      // Act & Assert
      await expect(authService.registerUser(testEmail, testPassword)).rejects.toMatchObject({
        message: 'Unexpected error',
        code: 'INTERNAL_ERROR',
      });

      expect(tokenGenerator.generateToken).not.toHaveBeenCalled();
    });

    it('should generate token with correct user information', async () => {
      // Arrange
      const mockUser: User = {
        id: testUserId,
        email: testEmail,
        createdAt: new Date(),
        provider: 'keycloak',
      };

      const mockAuthToken = {
        token: 'test-jwt-token-with-payload',
        userId: testUserId,
        email: testEmail,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        issuedBy: 'keycloak' as const,
      };

      mockKeycloakService.createUser.mockResolvedValue(mockUser);
      (tokenGenerator.generateToken as jest.Mock).mockReturnValue(mockAuthToken);

      // Act
      const result = await authService.registerUser(testEmail, testPassword);

      // Assert: Verify token contains correct user information
      expect(result.token).toBe(mockAuthToken.token);
      expect(tokenGenerator.generateToken).toHaveBeenCalledWith(testUserId, testEmail);
    });
  });

  describe('loginUser', () => {
    const testEmail = 'existing@example.com';
    const testPassword = 'correctPassword123';
    const testUserId = 'b2c3d4e5-f6a7-8901-bcde-f1234567890a';

    it('should successfully authenticate user with valid credentials', async () => {
      // Arrange: Setup mock responses
      const mockKeycloakToken = {
        token: 'keycloak-access-token',
        userId: testUserId,
        email: testEmail,
        expiresAt: new Date(Date.now() + 300000), // 5 minutes
        issuedBy: 'keycloak' as const,
      };

      const mockAuthToken = {
        token: 'our-jwt-token',
        userId: testUserId,
        email: testEmail,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        issuedBy: 'keycloak' as const,
      };

      mockKeycloakService.authenticateUser.mockResolvedValue(mockKeycloakToken);
      (tokenGenerator.generateToken as jest.Mock).mockReturnValue(mockAuthToken);

      // Act
      const result = await authService.loginUser(testEmail, testPassword);

      // Assert
      expect(result).toEqual({
        user: {
          id: testUserId,
          email: testEmail,
          createdAt: expect.any(Date),
          provider: 'keycloak',
        },
        token: mockAuthToken.token,
      });
      expect(mockKeycloakService.authenticateUser).toHaveBeenCalledWith(testEmail, testPassword);
      expect(mockKeycloakService.authenticateUser).toHaveBeenCalledTimes(1);
      expect(tokenGenerator.generateToken).toHaveBeenCalledWith(testUserId, testEmail);
      expect(tokenGenerator.generateToken).toHaveBeenCalledTimes(1);
    });

    it('should throw INVALID_CREDENTIALS error when password is wrong', async () => {
      // Arrange: Mock INVALID_CREDENTIALS error from KeycloakService
      const invalidCredsError: any = new Error('Invalid email or password');
      invalidCredsError.code = 'INVALID_CREDENTIALS';
      invalidCredsError.statusCode = 401;

      mockKeycloakService.authenticateUser.mockRejectedValue(invalidCredsError);

      // Act & Assert
      await expect(authService.loginUser(testEmail, 'wrongPassword')).rejects.toMatchObject({
        message: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS',
        statusCode: 401,
      });

      expect(mockKeycloakService.authenticateUser).toHaveBeenCalledWith(testEmail, 'wrongPassword');
      expect(tokenGenerator.generateToken).not.toHaveBeenCalled();
    });

    it('should throw USER_NOT_FOUND error when user does not exist', async () => {
      // Arrange: Mock USER_NOT_FOUND error from KeycloakService
      const userNotFoundError: any = new Error('User not found');
      userNotFoundError.code = 'USER_NOT_FOUND';
      userNotFoundError.statusCode = 404;

      mockKeycloakService.authenticateUser.mockRejectedValue(userNotFoundError);

      // Act & Assert
      await expect(authService.loginUser('notfound@example.com', testPassword)).rejects.toMatchObject({
        message: 'User not found',
        code: 'USER_NOT_FOUND',
        statusCode: 404,
      });

      expect(mockKeycloakService.authenticateUser).toHaveBeenCalledWith('notfound@example.com', testPassword);
      expect(tokenGenerator.generateToken).not.toHaveBeenCalled();
    });

    it('should throw NETWORK_ERROR when Keycloak API fails', async () => {
      // Arrange: Mock network error from KeycloakService
      const networkError: any = new Error('Failed to connect to Keycloak server');
      networkError.code = 'NETWORK_ERROR';
      networkError.statusCode = 500;

      mockKeycloakService.authenticateUser.mockRejectedValue(networkError);

      // Act & Assert
      await expect(authService.loginUser(testEmail, testPassword)).rejects.toMatchObject({
        message: 'Failed to connect to Keycloak server',
        code: 'NETWORK_ERROR',
        statusCode: 500,
      });

      expect(mockKeycloakService.authenticateUser).toHaveBeenCalledWith(testEmail, testPassword);
      expect(tokenGenerator.generateToken).not.toHaveBeenCalled();
    });

    it('should generate JWT token with correct payload after successful authentication', async () => {
      // Arrange
      const mockKeycloakToken = {
        token: 'keycloak-access-token-abc123',
        userId: testUserId,
        email: testEmail,
        expiresAt: new Date(Date.now() + 300000),
        issuedBy: 'keycloak' as const,
      };

      const mockAuthToken = {
        token: 'jwt-token-with-correct-payload',
        userId: testUserId,
        email: testEmail,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        issuedBy: 'keycloak' as const,
      };

      mockKeycloakService.authenticateUser.mockResolvedValue(mockKeycloakToken);
      (tokenGenerator.generateToken as jest.Mock).mockReturnValue(mockAuthToken);

      // Act
      const result = await authService.loginUser(testEmail, testPassword);

      // Assert: Verify JWT token generation with correct parameters
      expect(result.token).toBe('jwt-token-with-correct-payload');
      expect(tokenGenerator.generateToken).toHaveBeenCalledWith(testUserId, testEmail);

      // Verify the token is included in the response
      expect(result).toHaveProperty('token', mockAuthToken.token);
      expect(result).toHaveProperty('user');
      expect(result.user.id).toBe(testUserId);
      expect(result.user.email).toBe(testEmail);
    });

    it('should build User object from Keycloak token data', async () => {
      // Arrange
      const mockKeycloakToken = {
        token: 'keycloak-token',
        userId: testUserId,
        email: testEmail,
        expiresAt: new Date(),
        issuedBy: 'keycloak' as const,
      };

      const mockAuthToken = {
        token: 'our-jwt',
        userId: testUserId,
        email: testEmail,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        issuedBy: 'keycloak' as const,
      };

      mockKeycloakService.authenticateUser.mockResolvedValue(mockKeycloakToken);
      (tokenGenerator.generateToken as jest.Mock).mockReturnValue(mockAuthToken);

      // Act
      const result = await authService.loginUser(testEmail, testPassword);

      // Assert: Verify user object structure
      expect(result.user).toMatchObject({
        id: testUserId,
        email: testEmail,
        provider: 'keycloak',
      });
      expect(result.user.createdAt).toBeInstanceOf(Date);
    });
  });
});
