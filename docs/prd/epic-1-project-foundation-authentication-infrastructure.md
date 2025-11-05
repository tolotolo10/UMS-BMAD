# Epic 1: Project Foundation & Authentication Infrastructure

**Expanded Goal:** Establish the complete backend infrastructure required for authentication. This includes setting up the monorepo project structure, configuring Keycloak as the identity platform, implementing backend API endpoints for user registration and login, and creating the authentication service layer that manages user operations and token validation. The epic delivers a fully testable backend authentication system that can be validated independently before any frontend development begins.

## Story 1.1: Project Foundation & Infrastructure Setup

**As a** developer,
**I want** a properly configured monorepo project structure with backend infrastructure and local Keycloak instance,
**so that** I have a solid foundation to build authentication services without configuration issues.

### Acceptance Criteria

1. Monorepo structure created with `/frontend`, `/backend`, and `/config` directories following the technical assumptions structure
2. Backend Node.js project initialized with Express.js, package.json with required dependencies (express, dotenv, cors, validator)
3. Docker Compose configuration created for local Keycloak instance (includes docker-compose.yml with Keycloak service definition, exposed ports, and admin credentials)
4. Basic Express server runs successfully on port 3000 with a GET /health endpoint that returns `{status: "ok", timestamp: ISO_timestamp}`
5. Environment variable configuration implemented with .env.example file documenting all required variables (KEYCLOAK_URL, KEYCLOAK_REALM, KEYCLOAK_CLIENT_ID, KEYCLOAK_CLIENT_SECRET, CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY, PORT)
6. CORS configured to allow frontend-backend communication in development environment
7. ESLint and Prettier configured with standard rules for code quality
8. README.md created with project overview, setup instructions, and prerequisites documentation
9. Basic error handling middleware implemented for unhandled routes and server errors
10. **Verification:** Running `docker-compose up -d && npm install && npm run dev` starts Keycloak and Express server without errors

## Story 1.2: Keycloak Integration & Configuration

**As a** backend developer,
**I want** Keycloak fully integrated with our backend system and properly configured for user management,
**so that** I can create users and authenticate them via Keycloak's REST API.

### Acceptance Criteria

1. Keycloak Admin Client integrated using `@keycloak/keycloak-admin-client` package or direct REST API implementation
2. Keycloak realm configured with appropriate realm name, client ID, and client secret for the application
3. Keycloak client utility module created (`backend/utils/keycloak.js`) with functions: `createUser(email, password)`, `authenticateUser(email, password)`, `validateToken(token)`
4. Connection test function implemented that verifies Keycloak API connectivity and admin access
5. Error handling for Keycloak-specific errors including user already exists (409), invalid credentials (401), network errors
6. Environment variables validated on server startup to ensure all Keycloak configuration is present
7. Keycloak initialization documented in README with instructions for creating realm, client, and obtaining credentials
8. Unit tests created for Keycloak utility functions (mock API responses for create user, authenticate, token validation)
9. **Verification:** Running the connection test successfully creates a test user in Keycloak and retrieves user details via API

## Story 1.3: User Registration API Implementation

**As a** application user,
**I want** to register a new account via the backend API,
**so that** I can create credentials for logging into the system.

### Acceptance Criteria

1. POST /api/auth/register endpoint created accepting JSON body with `{email, password}` fields
2. Input validation implemented using validator.js: email format validation, password minimum length 8 characters, input sanitization to prevent injection
3. User creation implemented via KeycloakService: create user in Keycloak identity provider
4. Success response returns HTTP 201 with JSON `{success: true, message: "Account created successfully", userId: string}`
5. Duplicate user error handling returns HTTP 409 with `{success: false, error: {code: "USER_EXISTS", message: "User already exists"}}`
6. Validation error handling returns HTTP 400 with specific messages: "Invalid email format", "Password must be at least 8 characters"
7. Network/API error handling returns HTTP 500 with `{success: false, error: {code: "REGISTRATION_FAILED", message: "Network error - please try again"}}`
8. Error normalization implemented via middleware that translates Keycloak-specific error codes into consistent user-facing messages
9. Unit tests created for registration logic covering: successful registration, duplicate user, invalid email, short password, API failures
10. Integration test created that makes actual POST request to /api/auth/register and verifies user creation in Keycloak
11. **Verification:** Using curl/Postman to POST valid credentials successfully creates user and returns 201; duplicate attempt returns 409

## Story 1.4: User Login API Implementation

**As a** returning user,
**I want** to authenticate via the backend API with my credentials,
**so that** I can log into the system and receive an authentication token.

### Acceptance Criteria

1. POST /api/auth/login endpoint created accepting JSON body with `{email, password}` fields
2. Input validation implemented for email format and password presence
3. Authentication implemented via KeycloakService: verify credentials against Keycloak identity provider
4. JWT token generation implemented upon successful authentication (using Keycloak issued token or custom token signed with JWT_SECRET)
5. httpOnly cookie created on successful login containing JWT token with appropriate expiration and security flags (Secure, SameSite)
6. Success response returns HTTP 200 with JSON `{success: true, message: "Login successful", user: {email: string}}`
7. Invalid credentials error handling returns HTTP 401 with `{success: false, error: {code: "INVALID_CREDENTIALS", message: "Invalid credentials"}}`
8. User not found error handling returns HTTP 404 with `{success: false, error: {code: "USER_NOT_FOUND", message: "User not found"}}`
9. Network/API error handling returns HTTP 500 with appropriate error code and message
10. Unit tests created for login logic covering: successful login, invalid password, user not found, API failures
11. Integration test created that registers a user and then successfully logs in with those credentials
12. **Verification:** Using curl/Postman to POST valid credentials returns 200, sets httpOnly cookie, and returns user email; invalid credentials return 401

## Story 1.5: Authentication Middleware & Integration Testing

**As a** backend developer,
**I want** token validation middleware and comprehensive integration tests,
**so that** protected routes are secure and the entire authentication flow is verified to work correctly.

### Acceptance Criteria

1. Token validation middleware created (`backend/middleware/auth.js`) that extracts JWT from httpOnly cookie and validates signature/expiration
2. GET /api/auth/success protected route created that requires valid token and returns `{success: true, user: {email: string}}`
3. Unauthorized access handling returns HTTP 401 when token is missing, invalid, or expired
4. Error normalization middleware finalized that catches all Keycloak errors and translates to consistent format
5. Integration test suite created covering complete flows: Register → verify success; Login → receive token → access protected route; Invalid credentials → 401; Duplicate user → 409; No token → 401
6. API documentation created (README section) listing all endpoints with request/response examples
7. Manual testing instructions documented for validation using curl/Postman
8. Performance verified to meet NFR2: authentication requests complete within 1 second
9. Security verification confirms NFR7: passwords never logged, NFR8: tokens stored securely, NFR9: input validation prevents injection
10. **Verification:** Running `npm test` executes all unit and integration tests with 100% pass rate; manual testing checklist confirms all auth flows work
