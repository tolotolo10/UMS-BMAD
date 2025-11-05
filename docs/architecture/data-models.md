# Data Models

The UMS Login system has a deliberately minimal data model reflecting its focused authentication scope. All interfaces are defined in the shared package (`/packages/shared/src/types/`) to ensure frontend and backend maintain consistent contracts.

## Model: User

**Purpose:** Represents an authenticated user in the system. This is the core business entity, intentionally minimal (email-only) per PRD scope.

**Key Attributes:**
- `id`: string - Unique identifier from Keycloak/Clerk
- `email`: string - User's email address (used for authentication and display)
- `createdAt`: Date - Account creation timestamp
- `provider`: 'keycloak' | 'clerk' - Indicates which identity provider created the user (for debugging dual-provider orchestration)

### TypeScript Interface

```typescript
/**
 * Represents an authenticated user in the UMS Login system.
 *
 * This model is intentionally minimal - only email is required per PRD scope.
 * Profile fields (name, avatar, etc.) are deferred to post-MVP.
 *
 * @property id - Unique identifier from identity provider (Keycloak user ID or Clerk user ID)
 * @property email - User's email address, must be unique across system
 * @property createdAt - Timestamp when account was created
 * @property provider - Which identity provider manages this user ('keycloak' | 'clerk')
 */
export interface User {
  id: string;
  email: string;
  createdAt: Date;
  provider: 'keycloak' | 'clerk';
}
```

### Relationships

- Has one `AuthToken` (one-to-one relationship during active session)
- Created by either Keycloak or Clerk identity provider (external relationship)

---

## Model: AuthToken

**Purpose:** Represents the JWT authentication token structure used for stateless session management.

**Key Attributes:**
- `token`: string - The JWT token string (stored in httpOnly cookie, never exposed to frontend JavaScript)
- `userId`: string - Reference to User.id
- `email`: string - Cached user email for quick access without token decode
- `expiresAt`: Date - Token expiration timestamp (default: 24 hours from issue)
- `issuedBy`: 'keycloak' | 'clerk' - Which provider issued the token

### TypeScript Interface

```typescript
/**
 * JWT authentication token payload structure.
 *
 * This interface defines the shape of decoded JWT tokens used for
 * authentication. The actual token string is stored in httpOnly cookies
 * and never exposed to frontend JavaScript (NFR8 security requirement).
 *
 * @property token - JWT token string (only used server-side)
 * @property userId - User ID from identity provider
 * @property email - User email (cached in token to avoid DB lookup)
 * @property expiresAt - Token expiration timestamp
 * @property issuedBy - Which identity provider issued this token
 */
export interface AuthToken {
  token: string;
  userId: string;
  email: string;
  expiresAt: Date;
  issuedBy: 'keycloak' | 'clerk';
}
```

### Relationships

- Belongs to one `User` (many-to-one relationship - user can have multiple tokens across devices, but each token belongs to one user)

---

## Model: ApiError

**Purpose:** Standardized error response format for all API failures, implementing FR6 requirement for specific user-friendly error messages.

**Key Attributes:**
- `code`: string - Machine-readable error code (e.g., 'USER_EXISTS', 'INVALID_CREDENTIALS')
- `message`: string - User-friendly error message (displayed in UI)
- `details`: Record<string, any> (optional) - Additional error context for debugging
- `timestamp`: string - ISO 8601 timestamp when error occurred
- `requestId`: string (optional) - Request correlation ID for debugging

### TypeScript Interface

```typescript
/**
 * Standardized API error response format.
 *
 * All backend errors are normalized to this structure before being sent
 * to the frontend. This ensures consistent error handling regardless of
 * whether Keycloak or Clerk caused the failure.
 *
 * Error codes (FR6 requirement):
 * - USER_EXISTS: Email already registered
 * - INVALID_CREDENTIALS: Wrong email/password
 * - INVALID_EMAIL: Email format validation failed
 * - INVALID_PASSWORD: Password too short
 * - NETWORK_ERROR: Connection to Keycloak/Clerk failed
 * - REGISTRATION_FAILED: Generic registration error
 * - LOGIN_FAILED: Generic login error
 * - UNAUTHORIZED: Missing or invalid token
 *
 * @property code - Machine-readable error code
 * @property message - User-friendly error message for display
 * @property details - Optional additional context (not shown to user)
 * @property timestamp - ISO 8601 timestamp of error occurrence
 * @property requestId - Optional correlation ID for debugging
 */
export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, any>;
  timestamp: string;
  requestId?: string;
}
```

### Relationships

- Returned by API endpoints instead of successful responses
- Not persisted (ephemeral error state)

---

## Model: RegisterRequest

**Purpose:** Request payload for user registration endpoint (POST /api/auth/register).

**Key Attributes:**
- `email`: string - User's email address (must be valid email format)
- `password`: string - User's password (minimum 8 characters per FR1)

### TypeScript Interface

```typescript
/**
 * Request payload for user registration.
 *
 * Validation rules (enforced on both frontend and backend):
 * - email: Must be valid email format (RFC 5322)
 * - password: Minimum 8 characters (FR1 requirement)
 *
 * @property email - User's email address
 * @property password - User's password (plaintext - sent over HTTPS, never logged)
 */
export interface RegisterRequest {
  email: string;
  password: string;
}
```

### Relationships

- Processed by `/api/auth/register` endpoint
- Validated against email format and password length rules
- Creates a new `User` on success

---

## Model: LoginRequest

**Purpose:** Request payload for user login endpoint (POST /api/auth/login).

**Key Attributes:**
- `email`: string - User's email address
- `password`: string - User's password

### TypeScript Interface

```typescript
/**
 * Request payload for user authentication.
 *
 * @property email - User's email address
 * @property password - User's password (plaintext - sent over HTTPS, never logged)
 */
export interface LoginRequest {
  email: string;
  password: string;
}
```

### Relationships

- Processed by `/api/auth/login` endpoint
- Validated against existing `User` records
- Generates an `AuthToken` on success

---

## Model: AuthResponse

**Purpose:** Success response for authentication operations (registration and login).

**Key Attributes:**
- `success`: boolean - Always `true` for success responses
- `message`: string - User-friendly success message (e.g., "Account created successfully")
- `user`: User - Authenticated user details (omits sensitive fields)

### TypeScript Interface

```typescript
/**
 * Success response for authentication endpoints.
 *
 * Used by both /api/auth/register and /api/auth/login endpoints.
 * The actual JWT token is set as an httpOnly cookie, not returned in JSON.
 *
 * @property success - Always true for success responses
 * @property message - User-friendly success message
 * @property user - Authenticated user details (email and ID only)
 */
export interface AuthResponse {
  success: true;
  message: string;
  user: {
    id: string;
    email: string;
  };
}
```

### Relationships

- Returned by successful authentication endpoints
- Accompanied by httpOnly cookie containing `AuthToken`
- Frontend uses `user.email` to display on success page

---

## Model: ErrorResponse

**Purpose:** Error wrapper for API error responses, provides consistent structure.

**Key Attributes:**
- `success`: boolean - Always `false` for error responses
- `error`: ApiError - The error details

### TypeScript Interface

```typescript
/**
 * Error response wrapper for API failures.
 *
 * All API errors return this structure, ensuring frontend can reliably
 * detect failures by checking `success === false`.
 *
 * @property success - Always false for error responses
 * @property error - The error details (ApiError structure)
 */
export interface ErrorResponse {
  success: false;
  error: ApiError;
}
```

### Relationships

- Wraps `ApiError` for all API error responses
- Enables frontend to distinguish success/error with type guards

---
