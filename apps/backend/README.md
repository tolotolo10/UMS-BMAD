# UMS Login Backend API

RESTful API server for user management and authentication using Keycloak.

## Technology Stack

- **Framework:** Express.js 4.18+
- **Language:** TypeScript 5.3+
- **Authentication:** JWT tokens (httpOnly cookies)
- **Identity Provider:** Keycloak 23.0
- **Testing:** Jest 29.x with Supertest
- **Logging:** Pino 8.x

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+
- Keycloak server running (via Docker Compose)

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env` file in the backend directory with the following variables:

```env
NODE_ENV=development
PORT=3000
KEYCLOAK_URL=http://localhost:8080
KEYCLOAK_REALM=ums-realm
KEYCLOAK_CLIENT_ID=ums-client
KEYCLOAK_CLIENT_SECRET=your-client-secret
KEYCLOAK_ADMIN_USERNAME=admin
KEYCLOAK_ADMIN_PASSWORD=admin
JWT_SECRET=your-jwt-secret-key-change-in-production
CORS_ORIGIN=http://localhost:5173
```

### Running the Server

```bash
# Development mode with hot reload
npm run dev

# Production mode
npm run build
npm start
```

### Running Tests

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- auth.routes.test.ts
```

## API Documentation

### Base URL

```
http://localhost:3000/api/auth
```

### Authentication Mechanism

All authenticated endpoints use **JWT tokens stored in httpOnly cookies**. The frontend never has direct access to the token - it's automatically sent with each request via the `auth_token` cookie.

**Cookie Configuration:**
- Name: `auth_token`
- HttpOnly: `true` (prevents JavaScript access)
- Secure: `true` (production only, requires HTTPS)
- SameSite: `strict` (CSRF protection)
- Max Age: 24 hours

---

## Endpoints

### 1. POST /api/auth/register

Register a new user account.

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Validation Rules:**
- `email`: Valid email format, automatically normalized (lowercase, trimmed)
- `password`: Minimum 8 characters

**Success Response (201 Created):**

```json
{
  "success": true,
  "message": "Account created successfully",
  "user": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "email": "user@example.com"
  }
}
```

**Response Headers:**
```
Set-Cookie: auth_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...; HttpOnly; Secure; SameSite=Strict; Max-Age=86400
```

**Error Responses:**

| Status Code | Error Code | Description |
|-------------|------------|-------------|
| 400 | `INVALID_EMAIL` | Email format is invalid |
| 400 | `INVALID_PASSWORD` | Password is less than 8 characters |
| 409 | `USER_EXISTS` | User with this email already exists |
| 500 | `NETWORK_ERROR` | Keycloak server unreachable |
| 500 | `REGISTRATION_FAILED` | Registration failed due to server error |

**Example Error Response:**

```json
{
  "success": false,
  "error": {
    "code": "USER_EXISTS",
    "message": "User already exists",
    "timestamp": "2025-11-04T12:34:56.789Z",
    "requestId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
  }
}
```

**cURL Example:**

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"securePassword123"}' \
  -c cookies.txt
```

---

### 2. POST /api/auth/login

Authenticate an existing user.

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Validation Rules:**
- `email`: Valid email format, automatically normalized
- `password`: Required (no minimum length check on login)

**Success Response (200 OK):**

```json
{
  "success": true,
  "message": "Login successful",
  "user": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "email": "user@example.com"
  }
}
```

**Response Headers:**
```
Set-Cookie: auth_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...; HttpOnly; Secure; SameSite=Strict; Max-Age=86400
```

**Error Responses:**

| Status Code | Error Code | Description |
|-------------|------------|-------------|
| 400 | `INVALID_EMAIL` | Email format is invalid |
| 401 | `INVALID_CREDENTIALS` | Email or password is incorrect |
| 404 | `USER_NOT_FOUND` | No user found with this email |
| 500 | `NETWORK_ERROR` | Keycloak server unreachable |

**Example Error Response:**

```json
{
  "success": false,
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password",
    "timestamp": "2025-11-04T12:34:56.789Z",
    "requestId": "b2c3d4e5-f6a7-8901-bcde-f1234567890a"
  }
}
```

**cURL Example:**

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"securePassword123"}' \
  -c cookies.txt
```

---

### 3. GET /api/auth/success

**Protected route** that requires valid authentication token. Returns user information from the token.

**Authentication Required:** Yes (via `auth_token` cookie)

**Request Headers:**
```
Cookie: auth_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Success Response (200 OK):**

```json
{
  "success": true,
  "user": {
    "email": "user@example.com"
  }
}
```

**Error Responses:**

| Status Code | Error Code | Description |
|-------------|------------|-------------|
| 401 | `UNAUTHORIZED` | Token missing, invalid, or expired |

**Example Error Responses:**

**Missing Token:**
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required",
    "timestamp": "2025-11-04T12:34:56.789Z",
    "requestId": "c3d4e5f6-a7b8-9012-cdef-123456789abc"
  }
}
```

**Invalid Token:**
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid token",
    "timestamp": "2025-11-04T12:34:56.789Z",
    "requestId": "d4e5f6a7-b8c9-0123-def4-567890abcdef"
  }
}
```

**Expired Token:**
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Token expired",
    "timestamp": "2025-11-04T12:34:56.789Z",
    "requestId": "e5f6a7b8-c9d0-1234-ef56-7890abcdef12"
  }
}
```

**cURL Example:**

```bash
curl -X GET http://localhost:3000/api/auth/success \
  -b cookies.txt
```

---

## Error Response Format

All API errors follow a consistent format:

```typescript
{
  success: false,
  error: {
    code: string,       // Error code (e.g., "USER_EXISTS", "INVALID_CREDENTIALS")
    message: string,    // Human-readable error message
    timestamp: string,  // ISO 8601 timestamp
    requestId: string   // Unique request ID for tracking
  }
}
```

### Error Codes Reference

| Error Code | HTTP Status | Description |
|------------|-------------|-------------|
| `UNAUTHORIZED` | 401 | Authentication required, invalid, or expired |
| `INVALID_CREDENTIALS` | 401 | Login credentials are incorrect |
| `INVALID_EMAIL` | 400 | Email format is invalid |
| `INVALID_PASSWORD` | 400 | Password doesn't meet requirements |
| `USER_EXISTS` | 409 | User already registered with this email |
| `USER_NOT_FOUND` | 404 | User doesn't exist in the system |
| `NETWORK_ERROR` | 500 | External service (Keycloak) unreachable |
| `REGISTRATION_FAILED` | 500 | Registration failed due to server error |
| `INTERNAL_ERROR` | 500 | Unexpected server error |
| `NOT_FOUND` | 404 | API endpoint not found |

---

## Manual Testing Instructions

### Step 1: Start Services

```bash
# Start Keycloak via Docker Compose (from project root)
docker-compose up -d

# Start backend server
cd apps/backend
npm run dev
```

Verify Keycloak is running: http://localhost:8080

### Step 2: Test Registration

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}' \
  -c cookies.txt -v
```

**Expected:**
- Status: 201 Created
- Response includes user ID and email
- `Set-Cookie` header with `auth_token`

### Step 3: Test Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}' \
  -c cookies.txt -v
```

**Expected:**
- Status: 200 OK
- Response includes user ID and email
- `Set-Cookie` header with `auth_token`

### Step 4: Test Protected Route (With Token)

```bash
curl -X GET http://localhost:3000/api/auth/success \
  -b cookies.txt -v
```

**Expected:**
- Status: 200 OK
- Response includes user email

### Step 5: Test Protected Route (Without Token)

```bash
curl -X GET http://localhost:3000/api/auth/success -v
```

**Expected:**
- Status: 401 Unauthorized
- Error code: `UNAUTHORIZED`
- Error message: "Authentication required"

### Step 6: Test Error Cases

**Invalid Email Format:**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"not-an-email","password":"password123"}' -v
```
**Expected:** 400 Bad Request, error code `INVALID_EMAIL`

**Password Too Short:**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"short"}' -v
```
**Expected:** 400 Bad Request, error code `INVALID_PASSWORD`

**Duplicate User:**
```bash
# Register same user twice
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}' -v
```
**Expected:** 409 Conflict, error code `USER_EXISTS`

**Invalid Credentials:**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"wrongpassword"}' -v
```
**Expected:** 401 Unauthorized, error code `INVALID_CREDENTIALS`

---

## Troubleshooting

### Issue: "NETWORK_ERROR" when registering/logging in

**Solution:**
1. Verify Keycloak is running: `docker ps | grep keycloak`
2. Check Keycloak health: http://localhost:8080
3. Verify environment variables are correct in `.env`
4. Check backend logs for connection errors

### Issue: "USER_NOT_FOUND" when logging in

**Solution:**
1. Ensure user was registered successfully first
2. Check email spelling (case-insensitive)
3. Verify Keycloak realm and client are configured correctly

### Issue: Tests failing with "Connection refused"

**Solution:**
1. Tests use mocked Keycloak service by default
2. If running integration tests, ensure test environment is configured
3. Check `jest.config.js` and test setup files

### Issue: "Invalid token" on protected routes

**Solution:**
1. Ensure you're sending the `auth_token` cookie with the request
2. Check JWT_SECRET matches between registration/login and token validation
3. Verify token hasn't expired (24-hour lifetime)
4. Use `-c cookies.txt` on login and `-b cookies.txt` on protected routes

---

## Security Considerations

1. **Token Storage:** Tokens are stored in httpOnly cookies, preventing XSS attacks
2. **Password Handling:** Passwords are never logged and are cleared from memory after processing
3. **Input Validation:** All inputs are validated before processing
4. **Error Messages:** Error messages don't leak sensitive information
5. **CORS:** Configured to only allow requests from frontend origin
6. **JWT Secret:** Must be strong and kept secret in production
7. **HTTPS:** Secure cookies only work over HTTPS in production

---

## Performance

All authentication endpoints meet **NFR2** requirements:
- Registration: < 1 second
- Login: < 1 second
- Protected route access: < 1 second

Performance is validated in integration tests (see Task 8 in Story 1.5).

---

## Development

### Project Structure

```
apps/backend/
├── src/
│   ├── config/          # Environment config, logger
│   ├── middleware/      # Auth, error handling, validation
│   ├── routes/          # API route handlers
│   ├── services/        # Business logic (Auth, Keycloak)
│   ├── types/           # TypeScript types, error classes
│   ├── utils/           # Utility functions (token generator)
│   └── index.ts         # Application entry point
├── tests/
│   ├── integration/     # Integration tests
│   └── unit/            # Unit tests
├── jest.config.js       # Jest configuration
├── tsconfig.json        # TypeScript configuration
└── package.json         # Dependencies and scripts
```

### Adding New Protected Routes

To add a new protected route:

1. Import the `validateToken` middleware:
```typescript
import { validateToken } from '../middleware/auth.middleware';
```

2. Add middleware to route definition:
```typescript
router.get('/your-route', validateToken, async (req, res, next) => {
  // Access user info from req.user
  const userId = req.user!.id;
  const email = req.user!.email;

  // Your route logic here
});
```

3. Handle unauthorized errors in your error middleware (already configured)

---

## License

Proprietary - UMS Login System
