/**
 * Unit tests for auth.middleware.ts
 * Tests validateToken middleware in isolation with mocked dependencies
 */

// Mock dependencies BEFORE imports
jest.mock('../../../src/config/env', () => ({
  config: {
    JWT_SECRET: 'test-secret-for-unit-tests',
  },
}));

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { validateToken } from '../../../src/middleware/auth.middleware';
import { UnauthorizedError } from '../../../src/types/errors';

// Mock jsonwebtoken
jest.mock('jsonwebtoken');
const mockJwtVerify = jwt.verify as jest.MockedFunction<typeof jwt.verify>;

describe('auth.middleware - validateToken', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    // Arrange: Reset mocks before each test
    mockRequest = {
      cookies: {},
    };
    mockResponse = {};
    mockNext = jest.fn();
    jest.clearAllMocks();
  });

  describe('Valid token scenarios', () => {
    it('should call next() and attach user to req.user when token is valid', () => {
      // Arrange: Valid token with all required fields
      const validTokenPayload = {
        userId: 'user-123',
        email: 'test@example.com',
        expiresAt: new Date(Date.now() + 300000), // Expires 5 minutes from now
        issuedBy: 'keycloak',
      };

      mockRequest.cookies = { auth_token: 'valid-jwt-token' };
      mockJwtVerify.mockReturnValue(validTokenPayload as any);

      // Act: Call validateToken middleware
      validateToken(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert: User should be attached to request
      expect(mockRequest.user).toEqual({
        id: 'user-123',
        email: 'test@example.com',
      });

      // Assert: next() should be called without error
      expect(mockNext).toHaveBeenCalledTimes(1);
      expect(mockNext).toHaveBeenCalledWith();

      // Assert: jwt.verify should be called with correct params
      expect(mockJwtVerify).toHaveBeenCalledWith(
        'valid-jwt-token',
        'test-secret-for-unit-tests'
      );
    });

    it('should handle token with future expiration correctly', () => {
      // Arrange: Token expires far in the future
      const validTokenPayload = {
        userId: 'user-456',
        email: 'future@example.com',
        expiresAt: new Date(Date.now() + 86400000), // Expires 24 hours from now
        issuedBy: 'keycloak',
      };

      mockRequest.cookies = { auth_token: 'future-token' };
      mockJwtVerify.mockReturnValue(validTokenPayload as any);

      // Act
      validateToken(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockRequest.user).toEqual({
        id: 'user-456',
        email: 'future@example.com',
      });
      expect(mockNext).toHaveBeenCalledWith();
    });
  });

  describe('Missing token scenarios', () => {
    it('should call next(UnauthorizedError) when auth_token cookie is missing', () => {
      // Arrange: No auth_token in cookies
      mockRequest.cookies = {};

      // Act
      validateToken(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert: next should be called with UnauthorizedError
      expect(mockNext).toHaveBeenCalledTimes(1);
      const error = (mockNext as jest.Mock).mock.calls[0][0];
      expect(error).toBeInstanceOf(UnauthorizedError);
      expect(error.message).toBe('Authentication required');
      expect(error.code).toBe('UNAUTHORIZED');
      expect(error.statusCode).toBe(401);

      // Assert: jwt.verify should not be called
      expect(mockJwtVerify).not.toHaveBeenCalled();

      // Assert: user should not be attached to request
      expect(mockRequest.user).toBeUndefined();
    });

    it('should call next(UnauthorizedError) when auth_token is null', () => {
      // Arrange: auth_token is explicitly null
      mockRequest.cookies = { auth_token: null };

      // Act
      validateToken(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      const error = (mockNext as jest.Mock).mock.calls[0][0];
      expect(error).toBeInstanceOf(UnauthorizedError);
      expect(error.message).toBe('Authentication required');
    });

    it('should call next(UnauthorizedError) when auth_token is empty string', () => {
      // Arrange: auth_token is empty string
      mockRequest.cookies = { auth_token: '' };

      // Act
      validateToken(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      const error = (mockNext as jest.Mock).mock.calls[0][0];
      expect(error).toBeInstanceOf(UnauthorizedError);
      expect(error.message).toBe('Authentication required');
    });
  });

  describe('Invalid signature scenarios', () => {
    it('should call next(UnauthorizedError) when jwt.verify throws error', () => {
      // Arrange: jwt.verify throws JsonWebTokenError
      mockRequest.cookies = { auth_token: 'invalid-signature-token' };
      mockJwtVerify.mockImplementation(() => {
        throw new Error('invalid signature');
      });

      // Act
      validateToken(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockNext).toHaveBeenCalledTimes(1);
      const error = (mockNext as jest.Mock).mock.calls[0][0];
      expect(error).toBeInstanceOf(UnauthorizedError);
      expect(error.message).toBe('Invalid token');
      expect(error.code).toBe('UNAUTHORIZED');

      // Assert: user should not be attached
      expect(mockRequest.user).toBeUndefined();
    });

    it('should call next(UnauthorizedError) when token is malformed', () => {
      // Arrange: Malformed token causes jwt.verify to throw
      mockRequest.cookies = { auth_token: 'not.a.jwt' };
      mockJwtVerify.mockImplementation(() => {
        throw new Error('jwt malformed');
      });

      // Act
      validateToken(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      const error = (mockNext as jest.Mock).mock.calls[0][0];
      expect(error).toBeInstanceOf(UnauthorizedError);
      expect(error.message).toBe('Invalid token');
    });
  });

  describe('Expired token scenarios', () => {
    it('should call next(UnauthorizedError) when token is expired', () => {
      // Arrange: Token expired 1 minute ago
      const expiredTokenPayload = {
        userId: 'user-789',
        email: 'expired@example.com',
        expiresAt: new Date(Date.now() - 60000), // Expired 1 minute ago
        issuedBy: 'keycloak',
      };

      mockRequest.cookies = { auth_token: 'expired-token' };
      mockJwtVerify.mockReturnValue(expiredTokenPayload as any);

      // Act
      validateToken(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockNext).toHaveBeenCalledTimes(1);
      const error = (mockNext as jest.Mock).mock.calls[0][0];
      expect(error).toBeInstanceOf(UnauthorizedError);
      expect(error.message).toBe('Token expired');
      expect(error.code).toBe('UNAUTHORIZED');

      // Assert: user should not be attached
      expect(mockRequest.user).toBeUndefined();
    });

    it('should call next(UnauthorizedError) when token expired exactly now', () => {
      // Arrange: Token expires at current timestamp
      const nowExpiredTokenPayload = {
        userId: 'user-999',
        email: 'now@example.com',
        expiresAt: new Date(Date.now() - 1), // Expired 1ms ago
        issuedBy: 'keycloak',
      };

      mockRequest.cookies = { auth_token: 'now-expired-token' };
      mockJwtVerify.mockReturnValue(nowExpiredTokenPayload as any);

      // Act
      validateToken(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      const error = (mockNext as jest.Mock).mock.calls[0][0];
      expect(error).toBeInstanceOf(UnauthorizedError);
      expect(error.message).toBe('Token expired');
    });
  });

  describe('Token with missing required fields scenarios', () => {
    it('should call next(UnauthorizedError) when userId is missing', () => {
      // Arrange: Token missing userId field
      const incompleteTokenPayload = {
        email: 'noid@example.com',
        expiresAt: new Date(Date.now() + 300000),
        issuedBy: 'keycloak',
      };

      mockRequest.cookies = { auth_token: 'no-userid-token' };
      mockJwtVerify.mockReturnValue(incompleteTokenPayload as any);

      // Act
      validateToken(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      const error = (mockNext as jest.Mock).mock.calls[0][0];
      expect(error).toBeInstanceOf(UnauthorizedError);
      expect(error.message).toBe('Invalid token');

      // Assert: user should not be attached
      expect(mockRequest.user).toBeUndefined();
    });

    it('should call next(UnauthorizedError) when email is missing', () => {
      // Arrange: Token missing email field
      const incompleteTokenPayload = {
        userId: 'user-without-email',
        expiresAt: new Date(Date.now() + 300000),
        issuedBy: 'keycloak',
      };

      mockRequest.cookies = { auth_token: 'no-email-token' };
      mockJwtVerify.mockReturnValue(incompleteTokenPayload as any);

      // Act
      validateToken(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      const error = (mockNext as jest.Mock).mock.calls[0][0];
      expect(error).toBeInstanceOf(UnauthorizedError);
      expect(error.message).toBe('Invalid token');
    });

    it('should call next(UnauthorizedError) when both userId and email are missing', () => {
      // Arrange: Token missing both userId and email
      const incompleteTokenPayload = {
        expiresAt: new Date(Date.now() + 300000),
        issuedBy: 'keycloak',
      };

      mockRequest.cookies = { auth_token: 'no-fields-token' };
      mockJwtVerify.mockReturnValue(incompleteTokenPayload as any);

      // Act
      validateToken(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      const error = (mockNext as jest.Mock).mock.calls[0][0];
      expect(error).toBeInstanceOf(UnauthorizedError);
      expect(error.message).toBe('Invalid token');
    });

    it('should call next(UnauthorizedError) when userId is empty string', () => {
      // Arrange: Token has empty string userId
      const emptyUserIdTokenPayload = {
        userId: '',
        email: 'test@example.com',
        expiresAt: new Date(Date.now() + 300000),
        issuedBy: 'keycloak',
      };

      mockRequest.cookies = { auth_token: 'empty-userid-token' };
      mockJwtVerify.mockReturnValue(emptyUserIdTokenPayload as any);

      // Act
      validateToken(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      const error = (mockNext as jest.Mock).mock.calls[0][0];
      expect(error).toBeInstanceOf(UnauthorizedError);
      expect(error.message).toBe('Invalid token');
    });
  });

  describe('Security verification', () => {
    it('should never log tokens in any scenario', () => {
      // This test verifies that the middleware implementation doesn't log tokens
      // Note: We're checking the implementation doesn't use console.log or logger with tokens

      // Arrange: Spy on console methods
      const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const validTokenPayload = {
        userId: 'secure-user-123',
        email: 'secure@example.com',
        expiresAt: new Date(Date.now() + 300000),
        issuedBy: 'keycloak',
      };

      mockRequest.cookies = { auth_token: 'secret-token-value' };
      mockJwtVerify.mockReturnValue(validTokenPayload as any);

      // Act
      validateToken(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert: Token should never appear in logs
      expect(consoleLogSpy).not.toHaveBeenCalledWith(
        expect.stringContaining('secret-token-value')
      );
      expect(consoleErrorSpy).not.toHaveBeenCalledWith(
        expect.stringContaining('secret-token-value')
      );

      // Cleanup
      consoleLogSpy.mockRestore();
      consoleErrorSpy.mockRestore();
    });
  });
});
