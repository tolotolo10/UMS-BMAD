/**
 * Shared Types for UMS Login System
 * These types are shared between frontend and backend
 */

/**
 * User Interface
 * Represents a user in the system
 */
export interface User {
  id: string;              // Keycloak UUID format: a1b2c3d4-e5f6-7890-abcd-ef1234567890
  email: string;
  createdAt: Date;
  provider: 'keycloak' | 'clerk';
}

/**
 * AuthToken Interface
 * Represents an authentication token
 */
export interface AuthToken {
  token: string;
  userId: string;
  email: string;
  expiresAt: Date;
  issuedBy: 'keycloak' | 'clerk';
}

/**
 * ApiError Interface
 * Standardized error format for API responses
 */
export interface ApiError {
  code: string;            // USER_EXISTS, INVALID_CREDENTIALS, INVALID_EMAIL, NETWORK_ERROR
  message: string;
  details?: Record<string, any>;
  timestamp: string;       // ISO 8601 format
  requestId?: string;
}

/**
 * RegisterRequest Interface
 * Request body for user registration
 */
export interface RegisterRequest {
  email: string;
  password: string;
}

/**
 * LoginRequest Interface
 * Request body for user login
 */
export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * AuthResponse Interface
 * Success response for authentication operations
 */
export interface AuthResponse {
  success: true;
  message: string;
  user: {
    id: string;
    email: string;
  };
}

/**
 * ErrorResponse Interface
 * Error response format for all API errors
 */
export interface ErrorResponse {
  success: false;
  error: ApiError;
}
