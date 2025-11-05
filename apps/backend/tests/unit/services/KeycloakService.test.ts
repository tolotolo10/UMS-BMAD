/**
 * Unit Tests for KeycloakService
 * Tests all Keycloak integration functions with mocked API responses
 */

import { KeycloakService } from '../../../src/services/KeycloakService';
import KcAdminClient from '@keycloak/keycloak-admin-client';
import axios from 'axios';

// Mock dependencies
jest.mock('@keycloak/keycloak-admin-client');
jest.mock('axios');
jest.mock('../../../src/config/logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  },
}));

// Mock environment config
jest.mock('../../../src/config/env', () => ({
  config: {
    KEYCLOAK_URL: 'http://localhost:8080',
    KEYCLOAK_REALM: 'test-realm',
    KEYCLOAK_CLIENT_ID: 'test-client',
    KEYCLOAK_CLIENT_SECRET: 'test-secret',
    KEYCLOAK_ADMIN_USERNAME: 'admin',
    KEYCLOAK_ADMIN_PASSWORD: 'admin',
  },
}));

describe('KeycloakService', () => {
  let keycloakService: KeycloakService;
  let mockAuth: jest.Mock;
  let mockUsersFind: jest.Mock;
  let mockUsersCreate: jest.Mock;
  let mockUsersFindOne: jest.Mock;
  let mockRealmsFindOne: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    // Create individual mocks
    mockAuth = jest.fn();
    mockUsersFind = jest.fn();
    mockUsersCreate = jest.fn();
    mockUsersFindOne = jest.fn();
    mockRealmsFindOne = jest.fn();

    // Create mock admin client
    const mockAdminClient = {
      auth: mockAuth,
      users: {
        find: mockUsersFind,
        create: mockUsersCreate,
        findOne: mockUsersFindOne,
      },
      realms: {
        findOne: mockRealmsFindOne,
      },
    } as any;

    // Mock KcAdminClient constructor
    (KcAdminClient as jest.MockedClass<typeof KcAdminClient>).mockImplementation(() => mockAdminClient);

    keycloakService = new KeycloakService();
  });

  describe('createUser', () => {
    it('should successfully create a user in Keycloak', async () => {
      // Arrange
      const email = 'test@example.com';
      const password = 'SecurePassword123!';
      const mockUserId = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

      mockAuth.mockResolvedValue(undefined);
      mockUsersFind.mockResolvedValue([]);
      mockUsersCreate.mockResolvedValue({ id: mockUserId });
      mockUsersFindOne.mockResolvedValue({
        id: mockUserId,
        email,
        createdTimestamp: Date.now(),
      });

      // Act
      const result = await keycloakService.createUser(email, password);

      // Assert
      expect(result).toEqual({
        id: mockUserId,
        email,
        createdAt: expect.any(Date),
        provider: 'keycloak',
      });
      expect(mockUsersCreate).toHaveBeenCalledWith({
        realm: 'test-realm',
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
    });

    it('should throw USER_EXISTS error when user already exists (409)', async () => {
      // Arrange
      const email = 'existing@example.com';
      const password = 'SecurePassword123!';

      mockAuth.mockResolvedValue(undefined);
      mockUsersFind.mockResolvedValue([{ id: 'existing-id', email }]);

      // Act & Assert
      await expect(keycloakService.createUser(email, password)).rejects.toMatchObject({
        message: 'User already exists',
        code: 'USER_EXISTS',
      });
    });

    it('should handle network errors', async () => {
      // Arrange
      const email = 'test@example.com';
      const password = 'SecurePassword123!';
      const networkError: any = new Error('Network error');
      networkError.code = 'ECONNREFUSED';

      mockAuth.mockRejectedValue(networkError);

      // Act & Assert
      await expect(keycloakService.createUser(email, password)).rejects.toMatchObject({
        message: 'Failed to connect to Keycloak server',
        code: 'NETWORK_ERROR',
      });
    });
  });

  describe('authenticateUser', () => {
    it('should successfully authenticate a user', async () => {
      // Arrange
      const email = 'test@example.com';
      const password = 'SecurePassword123!';
      const mockAccessToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyLWlkIiwiZW1haWwiOiJ0ZXN0QGV4YW1wbGUuY29tIiwiZXhwIjoxNzAwMDAwMDAwfQ.test';

      (axios.post as jest.Mock).mockResolvedValue({
        data: {
          access_token: mockAccessToken,
          token_type: 'Bearer',
          expires_in: 300,
        },
      });

      // Act
      const result = await keycloakService.authenticateUser(email, password);

      // Assert
      expect(result).toEqual({
        token: mockAccessToken,
        userId: expect.any(String),
        email: expect.any(String),
        expiresAt: expect.any(Date),
        issuedBy: 'keycloak',
      });
      expect(axios.post).toHaveBeenCalledWith(
        'http://localhost:8080/realms/test-realm/protocol/openid-connect/token',
        expect.any(URLSearchParams),
        expect.any(Object)
      );
    });

    it('should throw INVALID_CREDENTIALS error when credentials are wrong (401)', async () => {
      // Arrange
      const email = 'test@example.com';
      const password = 'WrongPassword';
      const error: any = new Error('Unauthorized');
      error.response = { status: 401 };

      (axios.post as jest.Mock).mockRejectedValue(error);

      // Act & Assert
      await expect(keycloakService.authenticateUser(email, password)).rejects.toMatchObject({
        message: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS',
      });
    });

    it('should handle network errors during authentication', async () => {
      // Arrange
      const email = 'test@example.com';
      const password = 'SecurePassword123!';
      const networkError: any = new Error('Network error');
      networkError.code = 'ETIMEDOUT';

      (axios.post as jest.Mock).mockRejectedValue(networkError);

      // Act & Assert
      await expect(keycloakService.authenticateUser(email, password)).rejects.toMatchObject({
        message: 'Failed to connect to Keycloak server',
        code: 'NETWORK_ERROR',
      });
    });
  });

  describe('validateToken', () => {
    it('should validate a valid token successfully', async () => {
      // Arrange
      const validToken = Buffer.from(
        JSON.stringify({ header: 'test' }) +
        '.' +
        Buffer.from(JSON.stringify({ sub: 'user-id', email: 'test@example.com', exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64') +
        '.signature'
      ).toString();

      mockAuth.mockResolvedValue(undefined);

      // Act
      const result = await keycloakService.validateToken(validToken);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.userId).toBe('user-id');
      expect(result.email).toBe('test@example.com');
    });

    it('should return invalid for expired token', async () => {
      // Arrange
      const expiredToken = Buffer.from(
        JSON.stringify({ header: 'test' }) +
        '.' +
        Buffer.from(JSON.stringify({ sub: 'user-id', email: 'test@example.com', exp: Math.floor(Date.now() / 1000) - 3600 })).toString('base64') +
        '.signature'
      ).toString();

      // Act
      const result = await keycloakService.validateToken(expiredToken);

      // Assert
      expect(result.valid).toBe(false);
    });

    it('should return invalid for malformed token', async () => {
      // Arrange
      const malformedToken = 'not.a.valid.token';

      // Act
      const result = await keycloakService.validateToken(malformedToken);

      // Assert
      expect(result.valid).toBe(false);
    });
  });

  describe('testConnection', () => {
    it('should successfully test Keycloak connection', async () => {
      // Arrange
      mockAuth.mockResolvedValue(undefined);
      mockRealmsFindOne.mockResolvedValue({
        realm: 'test-realm',
        id: 'realm-id',
      });

      // Act
      const result = await keycloakService.testConnection();

      // Assert
      expect(result).toBe(true);
      expect(mockAuth).toHaveBeenCalled();
      expect(mockRealmsFindOne).toHaveBeenCalledWith({
        realm: 'test-realm',
      });
    });

    it('should throw error when realm is not found', async () => {
      // Arrange
      mockAuth.mockResolvedValue(undefined);
      mockRealmsFindOne.mockResolvedValue(null);

      // Act & Assert
      await expect(keycloakService.testConnection()).rejects.toThrow();
    });

    it('should handle connection errors', async () => {
      // Arrange
      const connectionError: any = new Error('Connection failed');
      connectionError.code = 'ECONNREFUSED';

      mockAuth.mockRejectedValue(connectionError);

      // Act & Assert
      await expect(keycloakService.testConnection()).rejects.toMatchObject({
        message: 'Failed to connect to Keycloak server',
        code: 'NETWORK_ERROR',
      });
    });
  });

  describe('Error Normalization', () => {
    it('should normalize 400 Bad Request to INVALID_EMAIL', async () => {
      // Arrange
      const email = 'invalid-email';
      const password = 'Password123!';
      const error: any = new Error('Bad Request');
      error.response = { status: 400 };

      mockAuth.mockResolvedValue(undefined);
      mockUsersFind.mockResolvedValue([]);
      mockUsersCreate.mockRejectedValue(error);

      // Act & Assert
      await expect(keycloakService.createUser(email, password)).rejects.toMatchObject({
        message: 'Invalid email format',
        code: 'INVALID_EMAIL',
      });
    });
  });
});
