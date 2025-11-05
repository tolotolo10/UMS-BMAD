/**
 * Integration tests for /api/auth routes
 * Tests actual HTTP requests with mocked Keycloak service
 */

// Mock dependencies BEFORE imports
jest.mock('../../src/config/env', () => ({
  config: {
    NODE_ENV: 'test',
    JWT_SECRET: 'test-secret-key-for-jwt-signing',
    CORS_ORIGIN: 'http://localhost:3000',
    KEYCLOAK_URL: 'http://localhost:8080',
    KEYCLOAK_REALM: 'test-realm',
    KEYCLOAK_CLIENT_ID: 'test-client',
    KEYCLOAK_CLIENT_SECRET: 'test-secret',
    KEYCLOAK_ADMIN_USERNAME: 'admin',
    KEYCLOAK_ADMIN_PASSWORD: 'admin',
  },
}));
jest.mock('../../src/config/logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
  },
}));
jest.mock('uuid', () => ({
  v4: jest.fn(() => 'test-request-id-123'),
}));

// Mock KeycloakService at the module level
const mockCreateUser = jest.fn();
const mockAuthenticateUser = jest.fn();
jest.mock('../../src/services/KeycloakService', () => ({
  KeycloakService: jest.fn().mockImplementation(() => ({
    createUser: mockCreateUser,
    authenticateUser: mockAuthenticateUser,
  })),
  keycloakService: {
    createUser: mockCreateUser,
    authenticateUser: mockAuthenticateUser,
  },
}));

import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import authRoutes from '../../src/routes/auth.routes';
import { errorHandler, notFoundHandler } from '../../src/middleware/error.middleware';
import type { User } from '@ums-login/shared';

describe('POST /api/auth/register', () => {
  let app: express.Application;

  beforeAll(() => {
    // Setup Express app with routes and middleware
    app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use('/api/auth', authRoutes);
    app.use(notFoundHandler);
    app.use(errorHandler);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Successful registration', () => {
    it('should return 201 and set auth_token cookie for valid registration', async () => {
      // Arrange
      const testEmail = 'newuser@example.com';
      const testPassword = 'securePassword123';
      const mockUser: User = {
        id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
        email: testEmail,
        createdAt: new Date(),
        provider: 'keycloak',
      };

      mockCreateUser.mockResolvedValue(mockUser);

      // Act
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: testEmail, password: testPassword })
        .expect(201);

      // Assert response body
      expect(response.body).toEqual({
        success: true,
        message: 'Account created successfully',
        user: {
          id: mockUser.id,
          email: mockUser.email,
        },
      });

      // Assert auth_token cookie is set
      const cookies = response.headers['set-cookie'];
      expect(cookies).toBeDefined();
      expect(cookies[0]).toMatch(/^auth_token=/);
      expect(cookies[0]).toContain('HttpOnly');
      expect(cookies[0]).toContain('SameSite=Strict');
    });

    it('should call KeycloakService.createUser with correct parameters', async () => {
      // Arrange
      const testEmail = 'user@example.com';
      const testPassword = 'testPassword99';
      const mockUser: User = {
        id: 'user-id-123',
        email: testEmail,
        createdAt: new Date(),
        provider: 'keycloak',
      };

      mockCreateUser.mockResolvedValue(mockUser);

      // Act
      await request(app)
        .post('/api/auth/register')
        .send({ email: testEmail, password: testPassword })
        .expect(201);

      // Assert
      expect(mockCreateUser).toHaveBeenCalledWith(testEmail, testPassword);
      expect(mockCreateUser).toHaveBeenCalledTimes(1);
    });
  });

  describe('Validation errors', () => {
    it('should return 400 INVALID_EMAIL for invalid email format', async () => {
      // Act
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'invalid-email', password: 'password123' })
        .expect(400);

      // Assert
      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'INVALID_EMAIL',
          message: 'Invalid email format',
        },
      });
      expect(response.body.error.timestamp).toBeDefined();

      // Keycloak service should not be called
      expect(mockCreateUser).not.toHaveBeenCalled();
    });

    it('should return 400 INVALID_PASSWORD for password shorter than 8 characters', async () => {
      // Act
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@example.com', password: 'short' })
        .expect(400);

      // Assert
      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'INVALID_PASSWORD',
          message: 'Password must be at least 8 characters',
        },
      });
      expect(response.body.error.timestamp).toBeDefined();

      // Keycloak service should not be called
      expect(mockCreateUser).not.toHaveBeenCalled();
    });

    it('should return 400 for missing email field', async () => {
      // Act
      const response = await request(app)
        .post('/api/auth/register')
        .send({ password: 'password123' })
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_EMAIL');
    });

    it('should return 400 for missing password field', async () => {
      // Act
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@example.com' })
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_PASSWORD');
    });
  });

  describe('User exists error', () => {
    it('should return 409 USER_EXISTS when user already exists', async () => {
      // Arrange: Mock USER_EXISTS error from KeycloakService
      const userExistsError: any = new Error('User already exists');
      userExistsError.code = 'USER_EXISTS';
      userExistsError.statusCode = 409;

      mockCreateUser.mockRejectedValue(userExistsError);

      // Act
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'existing@example.com', password: 'password123' })
        .expect(409);

      // Assert
      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'USER_EXISTS',
          message: 'User already exists',
        },
      });
      expect(response.body.error.timestamp).toBeDefined();
    });
  });

  describe('Network and server errors', () => {
    it('should return 500 NETWORK_ERROR when Keycloak is unreachable', async () => {
      // Arrange: Mock network error
      const networkError: any = new Error('Failed to connect to Keycloak server');
      networkError.code = 'NETWORK_ERROR';
      networkError.statusCode = 500;

      mockCreateUser.mockRejectedValue(networkError);

      // Act
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@example.com', password: 'password123' })
        .expect(500);

      // Assert
      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: 'Network error - please try again',
        },
      });
      expect(response.body.error.timestamp).toBeDefined();
    });

    it('should return 500 INTERNAL_ERROR for unexpected server errors', async () => {
      // Arrange: Mock unexpected error
      const unexpectedError: any = new Error('Unexpected database error');
      unexpectedError.code = 'INTERNAL_ERROR';

      mockCreateUser.mockRejectedValue(unexpectedError);

      // Act
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@example.com', password: 'password123' })
        .expect(500);

      // Assert
      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
        },
      });
    });
  });

  describe('Email normalization', () => {
    it('should normalize email addresses (lowercase, trimmed)', async () => {
      // Arrange
      const inputEmail = '  Test.User@Example.COM  ';
      const normalizedEmail = 'test.user@example.com';
      const mockUser: User = {
        id: 'user-id-123',
        email: normalizedEmail,
        createdAt: new Date(),
        provider: 'keycloak',
      };

      mockCreateUser.mockResolvedValue(mockUser);

      // Act
      await request(app)
        .post('/api/auth/register')
        .send({ email: inputEmail, password: 'password123' })
        .expect(201);

      // Assert: Keycloak should be called with normalized email
      expect(mockCreateUser).toHaveBeenCalledWith(
        normalizedEmail,
        'password123'
      );
    });
  });
});

describe('POST /api/auth/login', () => {
  let app: express.Application;

  beforeAll(() => {
    // Setup Express app with routes and middleware
    app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use('/api/auth', authRoutes);
    app.use(notFoundHandler);
    app.use(errorHandler);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Successful login', () => {
    it('should return 200 and set auth_token cookie for valid credentials', async () => {
      // Arrange
      const testEmail = 'existing@example.com';
      const testPassword = 'correctPassword123';
      const testUserId = 'b2c3d4e5-f6a7-8901-bcde-f1234567890a';

      const mockKeycloakToken = {
        token: 'keycloak-access-token',
        userId: testUserId,
        email: testEmail,
        expiresAt: new Date(Date.now() + 300000),
        issuedBy: 'keycloak' as const,
      };

      mockAuthenticateUser.mockResolvedValue(mockKeycloakToken);

      // Act
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: testEmail, password: testPassword })
        .expect(200);

      // Assert response body
      expect(response.body).toEqual({
        success: true,
        message: 'Login successful',
        user: {
          id: testUserId,
          email: testEmail,
        },
      });

      // Assert auth_token cookie is set
      const cookies = response.headers['set-cookie'];
      expect(cookies).toBeDefined();
      expect(cookies[0]).toMatch(/^auth_token=/);
      expect(cookies[0]).toContain('HttpOnly');
      expect(cookies[0]).toContain('SameSite=Strict');
    });

    it('should call KeycloakService.authenticateUser with correct parameters', async () => {
      // Arrange
      const testEmail = 'user@example.com';
      const testPassword = 'myPassword123';
      const mockKeycloakToken = {
        token: 'keycloak-token',
        userId: 'user-id-123',
        email: testEmail,
        expiresAt: new Date(),
        issuedBy: 'keycloak' as const,
      };

      mockAuthenticateUser.mockResolvedValue(mockKeycloakToken);

      // Act
      await request(app)
        .post('/api/auth/login')
        .send({ email: testEmail, password: testPassword })
        .expect(200);

      // Assert
      expect(mockAuthenticateUser).toHaveBeenCalledWith(testEmail, testPassword);
      expect(mockAuthenticateUser).toHaveBeenCalledTimes(1);
    });
  });

  describe('Validation errors', () => {
    it('should return 400 INVALID_EMAIL for invalid email format', async () => {
      // Act
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'not-an-email', password: 'password123' })
        .expect(400);

      // Assert
      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'INVALID_EMAIL',
          message: 'Invalid email format',
        },
      });
      expect(response.body.error.timestamp).toBeDefined();

      // Keycloak service should not be called
      expect(mockAuthenticateUser).not.toHaveBeenCalled();
    });

    it('should return 400 for missing email field', async () => {
      // Act
      const response = await request(app)
        .post('/api/auth/login')
        .send({ password: 'password123' })
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_EMAIL');
      expect(mockAuthenticateUser).not.toHaveBeenCalled();
    });

    it('should return 400 for missing password field', async () => {
      // Act
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com' })
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(mockAuthenticateUser).not.toHaveBeenCalled();
    });
  });

  describe('Authentication errors', () => {
    it('should return 401 INVALID_CREDENTIALS for wrong password', async () => {
      // Arrange: Mock INVALID_CREDENTIALS error
      const invalidCredsError: any = new Error('Invalid email or password');
      invalidCredsError.code = 'INVALID_CREDENTIALS';
      invalidCredsError.statusCode = 401;

      mockAuthenticateUser.mockRejectedValue(invalidCredsError);

      // Act
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'user@example.com', password: 'wrongPassword' })
        .expect(401);

      // Assert
      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password',
        },
      });
      expect(response.body.error.timestamp).toBeDefined();

      // No cookie should be set
      const cookies = response.headers['set-cookie'];
      expect(cookies).toBeUndefined();
    });

    it('should return 404 USER_NOT_FOUND when user does not exist', async () => {
      // Arrange: Mock USER_NOT_FOUND error
      const userNotFoundError: any = new Error('User not found');
      userNotFoundError.code = 'USER_NOT_FOUND';
      userNotFoundError.statusCode = 404;

      mockAuthenticateUser.mockRejectedValue(userNotFoundError);

      // Act
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'notfound@example.com', password: 'password123' })
        .expect(404);

      // Assert
      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found',
        },
      });
      expect(response.body.error.timestamp).toBeDefined();
    });
  });

  describe('Network and server errors', () => {
    it('should return 500 NETWORK_ERROR when Keycloak is unreachable', async () => {
      // Arrange: Mock network error
      const networkError: any = new Error('Failed to connect to Keycloak server');
      networkError.code = 'NETWORK_ERROR';
      networkError.statusCode = 500;

      mockAuthenticateUser.mockRejectedValue(networkError);

      // Act
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'password123' })
        .expect(500);

      // Assert
      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: 'Network error - please try again',
        },
      });
      expect(response.body.error.timestamp).toBeDefined();
    });
  });

  describe('Complete registration + login flow', () => {
    it('should register a user and then successfully login with the same credentials', async () => {
      // Arrange
      const testEmail = 'newuser@example.com';
      const testPassword = 'securePassword123';
      const testUserId = 'c3d4e5f6-a7b8-9012-cdef-123456789abc';

      const mockUser: User = {
        id: testUserId,
        email: testEmail,
        createdAt: new Date(),
        provider: 'keycloak',
      };

      const mockKeycloakToken = {
        token: 'keycloak-token-after-login',
        userId: testUserId,
        email: testEmail,
        expiresAt: new Date(Date.now() + 300000),
        issuedBy: 'keycloak' as const,
      };

      // Step 1: Register
      mockCreateUser.mockResolvedValue(mockUser);

      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({ email: testEmail, password: testPassword })
        .expect(201);

      expect(registerResponse.body.success).toBe(true);
      expect(registerResponse.body.message).toBe('Account created successfully');

      // Step 2: Login with same credentials
      mockAuthenticateUser.mockResolvedValue(mockKeycloakToken);

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({ email: testEmail, password: testPassword })
        .expect(200);

      // Assert login response
      expect(loginResponse.body).toEqual({
        success: true,
        message: 'Login successful',
        user: {
          id: testUserId,
          email: testEmail,
        },
      });

      // Assert auth_token cookie is set
      const cookies = loginResponse.headers['set-cookie'];
      expect(cookies).toBeDefined();
      expect(cookies[0]).toMatch(/^auth_token=/);
      expect(cookies[0]).toContain('HttpOnly');
    });
  });

  describe('Email normalization', () => {
    it('should normalize email addresses before authentication', async () => {
      // Arrange
      const inputEmail = '  Test.Login@Example.COM  ';
      const normalizedEmail = 'test.login@example.com';
      const mockKeycloakToken = {
        token: 'token',
        userId: 'user-id',
        email: normalizedEmail,
        expiresAt: new Date(),
        issuedBy: 'keycloak' as const,
      };

      mockAuthenticateUser.mockResolvedValue(mockKeycloakToken);

      // Act
      await request(app)
        .post('/api/auth/login')
        .send({ email: inputEmail, password: 'password123' })
        .expect(200);

      // Assert: Keycloak should be called with normalized email
      expect(mockAuthenticateUser).toHaveBeenCalledWith(
        normalizedEmail,
        'password123'
      );
    });
  });
});

describe('GET /api/auth/success', () => {
  let app: express.Application;
  const JWT_SECRET = 'test-secret-key-for-jwt-signing';

  beforeAll(() => {
    // Setup Express app with routes and middleware
    app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use('/api/auth', authRoutes);
    app.use(notFoundHandler);
    app.use(errorHandler);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Protected route with valid token', () => {
    it('should return 200 and user email when valid token is provided', async () => {
      // Arrange: Register and login to get valid token
      const testEmail = 'authenticated@example.com';
      const testPassword = 'password123';
      const testUserId = 'd4e5f6a7-b8c9-0123-def4-567890abcdef';

      const mockUser: User = {
        id: testUserId,
        email: testEmail,
        createdAt: new Date(),
        provider: 'keycloak',
      };

      const mockKeycloakToken = {
        token: 'keycloak-token',
        userId: testUserId,
        email: testEmail,
        expiresAt: new Date(Date.now() + 300000), // 5 minutes from now
        issuedBy: 'keycloak' as const,
      };

      mockCreateUser.mockResolvedValue(mockUser);
      mockAuthenticateUser.mockResolvedValue(mockKeycloakToken);

      // Register user
      await request(app)
        .post('/api/auth/register')
        .send({ email: testEmail, password: testPassword })
        .expect(201);

      // Login to get auth cookie
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: testEmail, password: testPassword })
        .expect(200);

      const cookies = loginRes.headers['set-cookie'];

      // Act: Access protected route with auth cookie
      const res = await request(app)
        .get('/api/auth/success')
        .set('Cookie', cookies)
        .expect(200);

      // Assert
      expect(res.body).toEqual({
        success: true,
        user: {
          email: testEmail,
        },
      });
    });

    it('should accept manually crafted valid JWT token', async () => {
      // Arrange: Create valid token manually
      const testEmail = 'manual@example.com';
      const testUserId = 'manual-user-id-123';

      const tokenPayload = {
        userId: testUserId,
        email: testEmail,
        expiresAt: new Date(Date.now() + 300000), // 5 minutes from now
        issuedBy: 'keycloak',
      };

      const token = jwt.sign(tokenPayload, JWT_SECRET);

      // Act: Access protected route with manually crafted token
      const res = await request(app)
        .get('/api/auth/success')
        .set('Cookie', `auth_token=${token}`)
        .expect(200);

      // Assert
      expect(res.body).toEqual({
        success: true,
        user: {
          email: testEmail,
        },
      });
    });
  });

  describe('Protected route without token', () => {
    it('should return 401 UNAUTHORIZED when no token is provided', async () => {
      // Act: Access protected route without auth cookie
      const res = await request(app)
        .get('/api/auth/success')
        .expect(401);

      // Assert
      expect(res.body).toMatchObject({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      });
      expect(res.body.error.timestamp).toBeDefined();
      expect(res.body.error.requestId).toBeDefined();
    });
  });

  describe('Protected route with expired token', () => {
    it('should return 401 UNAUTHORIZED when token is expired', async () => {
      // Arrange: Create expired token
      const testEmail = 'expired@example.com';
      const testUserId = 'expired-user-id-123';

      const expiredTokenPayload = {
        userId: testUserId,
        email: testEmail,
        expiresAt: new Date(Date.now() - 1000), // Expired 1 second ago
        issuedBy: 'keycloak',
      };

      const expiredToken = jwt.sign(expiredTokenPayload, JWT_SECRET);

      // Act: Access protected route with expired token
      const res = await request(app)
        .get('/api/auth/success')
        .set('Cookie', `auth_token=${expiredToken}`)
        .expect(401);

      // Assert
      expect(res.body).toMatchObject({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Token expired',
        },
      });
      expect(res.body.error.timestamp).toBeDefined();
      expect(res.body.error.requestId).toBeDefined();
    });
  });

  describe('Protected route with invalid token', () => {
    it('should return 401 UNAUTHORIZED when token has invalid signature', async () => {
      // Arrange: Create token with wrong secret
      const testEmail = 'invalid@example.com';
      const testUserId = 'invalid-user-id-123';

      const tokenPayload = {
        userId: testUserId,
        email: testEmail,
        expiresAt: new Date(Date.now() + 300000),
        issuedBy: 'keycloak',
      };

      const invalidToken = jwt.sign(tokenPayload, 'wrong-secret-key');

      // Act: Access protected route with invalid token
      const res = await request(app)
        .get('/api/auth/success')
        .set('Cookie', `auth_token=${invalidToken}`)
        .expect(401);

      // Assert
      expect(res.body).toMatchObject({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Invalid token',
        },
      });
      expect(res.body.error.timestamp).toBeDefined();
    });

    it('should return 401 UNAUTHORIZED when token is malformed', async () => {
      // Arrange: Use completely malformed token
      const malformedToken = 'this-is-not-a-valid-jwt-token';

      // Act: Access protected route with malformed token
      const res = await request(app)
        .get('/api/auth/success')
        .set('Cookie', `auth_token=${malformedToken}`)
        .expect(401);

      // Assert
      expect(res.body).toMatchObject({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Invalid token',
        },
      });
      expect(res.body.error.timestamp).toBeDefined();
    });

    it('should return 401 UNAUTHORIZED when token is missing required fields', async () => {
      // Arrange: Create token with missing userId field
      const incompleteTokenPayload = {
        email: 'incomplete@example.com',
        expiresAt: new Date(Date.now() + 300000),
      };

      const incompleteToken = jwt.sign(incompleteTokenPayload, JWT_SECRET);

      // Act: Access protected route with incomplete token
      const res = await request(app)
        .get('/api/auth/success')
        .set('Cookie', `auth_token=${incompleteToken}`)
        .expect(401);

      // Assert: Middleware should handle missing userId gracefully
      expect(res.body).toMatchObject({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
        },
      });
    });
  });

  describe('End-to-end authentication flow', () => {
    it('should complete full flow: register → login → access protected route', async () => {
      // Arrange
      const testEmail = 'e2e@example.com';
      const testPassword = 'e2ePassword123';
      const testUserId = 'e2e-user-id-456';

      const mockUser: User = {
        id: testUserId,
        email: testEmail,
        createdAt: new Date(),
        provider: 'keycloak',
      };

      const mockKeycloakToken = {
        token: 'e2e-keycloak-token',
        userId: testUserId,
        email: testEmail,
        expiresAt: new Date(Date.now() + 300000),
        issuedBy: 'keycloak' as const,
      };

      mockCreateUser.mockResolvedValue(mockUser);
      mockAuthenticateUser.mockResolvedValue(mockKeycloakToken);

      // Step 1: Register new user
      const registerRes = await request(app)
        .post('/api/auth/register')
        .send({ email: testEmail, password: testPassword })
        .expect(201);

      expect(registerRes.body.success).toBe(true);
      expect(registerRes.body.message).toBe('Account created successfully');
      expect(registerRes.body.user.email).toBe(testEmail);

      // Step 2: Login with registered credentials
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: testEmail, password: testPassword })
        .expect(200);

      expect(loginRes.body.success).toBe(true);
      expect(loginRes.body.message).toBe('Login successful');
      expect(loginRes.body.user.email).toBe(testEmail);

      const cookies = loginRes.headers['set-cookie'];
      expect(cookies).toBeDefined();

      // Step 3: Access protected route with auth cookie
      const successRes = await request(app)
        .get('/api/auth/success')
        .set('Cookie', cookies)
        .expect(200);

      expect(successRes.body).toEqual({
        success: true,
        user: {
          email: testEmail,
        },
      });

      // All steps succeeded - full authentication flow working!
    });
  });
});

describe('Performance Requirements (NFR2)', () => {
  let app: express.Application;

  beforeAll(() => {
    // Setup Express app with routes and middleware
    app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use('/api/auth', authRoutes);
    app.use(notFoundHandler);
    app.use(errorHandler);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('POST /register should complete within 1 second', async () => {
    // Arrange
    const testEmail = 'perf-register@example.com';
    const testPassword = 'password123';
    const mockUser: User = {
      id: 'perf-user-123',
      email: testEmail,
      createdAt: new Date(),
      provider: 'keycloak',
    };

    mockCreateUser.mockResolvedValue(mockUser);

    // Act: Measure performance
    const startTime = performance.now();

    await request(app)
      .post('/api/auth/register')
      .send({ email: testEmail, password: testPassword })
      .expect(201);

    const endTime = performance.now();
    const duration = endTime - startTime;

    // Assert: Request should complete within 1000ms
    expect(duration).toBeLessThan(1000);

    // Log performance metrics
    console.log(`Registration completed in ${duration.toFixed(2)}ms`);
  });

  it('POST /login should complete within 1 second', async () => {
    // Arrange
    const testEmail = 'perf-login@example.com';
    const testPassword = 'password123';
    const mockKeycloakToken = {
      token: 'perf-token',
      userId: 'perf-user-456',
      email: testEmail,
      expiresAt: new Date(Date.now() + 300000),
      issuedBy: 'keycloak' as const,
    };

    mockAuthenticateUser.mockResolvedValue(mockKeycloakToken);

    // Act: Measure performance
    const startTime = performance.now();

    await request(app)
      .post('/api/auth/login')
      .send({ email: testEmail, password: testPassword })
      .expect(200);

    const endTime = performance.now();
    const duration = endTime - startTime;

    // Assert: Request should complete within 1000ms
    expect(duration).toBeLessThan(1000);

    // Log performance metrics
    console.log(`Login completed in ${duration.toFixed(2)}ms`);
  });

  it('GET /success should complete within 1 second', async () => {
    // Arrange: Create valid token
    const testEmail = 'perf-success@example.com';
    const testUserId = 'perf-user-789';
    const JWT_SECRET = 'test-secret-key-for-jwt-signing';

    const tokenPayload = {
      userId: testUserId,
      email: testEmail,
      expiresAt: new Date(Date.now() + 300000),
      issuedBy: 'keycloak',
    };

    const token = jwt.sign(tokenPayload, JWT_SECRET);

    // Act: Measure performance
    const startTime = performance.now();

    await request(app)
      .get('/api/auth/success')
      .set('Cookie', `auth_token=${token}`)
      .expect(200);

    const endTime = performance.now();
    const duration = endTime - startTime;

    // Assert: Request should complete within 1000ms
    expect(duration).toBeLessThan(1000);

    // Log performance metrics
    console.log(`Protected route access completed in ${duration.toFixed(2)}ms`);
  });

  it('Complete authentication flow should complete within 3 seconds total', async () => {
    // Arrange
    const testEmail = 'perf-e2e@example.com';
    const testPassword = 'password123';
    const testUserId = 'perf-e2e-user-999';

    const mockUser: User = {
      id: testUserId,
      email: testEmail,
      createdAt: new Date(),
      provider: 'keycloak',
    };

    const mockKeycloakToken = {
      token: 'perf-e2e-token',
      userId: testUserId,
      email: testEmail,
      expiresAt: new Date(Date.now() + 300000),
      issuedBy: 'keycloak' as const,
    };

    mockCreateUser.mockResolvedValue(mockUser);
    mockAuthenticateUser.mockResolvedValue(mockKeycloakToken);

    // Act: Measure end-to-end performance
    const startTime = performance.now();

    // Step 1: Register
    await request(app)
      .post('/api/auth/register')
      .send({ email: testEmail, password: testPassword })
      .expect(201);

    // Step 2: Login
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: testEmail, password: testPassword })
      .expect(200);

    const cookies = loginRes.headers['set-cookie'];

    // Step 3: Access protected route
    await request(app)
      .get('/api/auth/success')
      .set('Cookie', cookies)
      .expect(200);

    const endTime = performance.now();
    const duration = endTime - startTime;

    // Assert: Complete flow should complete within 3000ms (3 seconds)
    // Since each individual request should be < 1s, 3 requests should be < 3s
    expect(duration).toBeLessThan(3000);

    // Log performance metrics
    console.log(`Complete E2E flow completed in ${duration.toFixed(2)}ms`);
  });
});
