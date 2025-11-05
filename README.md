# UMS Login - User Management System

A full-stack authentication and login system built with React, Express.js, TypeScript, and dual identity provider integration (Keycloak + Clerk).

## Table of Contents

- [Project Overview](#project-overview)
- [Prerequisites](#prerequisites)
- [Project Structure](#project-structure)
- [Setup Instructions](#setup-instructions)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Manual Testing](#manual-testing)
- [Development Commands](#development-commands)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Troubleshooting](#troubleshooting)
- [Known Issues](#known-issues)
- [Future Enhancements](#future-enhancements)
- [Contributing](#contributing)

## Project Overview

This project implements a user management system with the following features:
- User registration and account creation with email/password
- User login with session management via httpOnly cookies
- Dual identity provider support (Keycloak for core authentication, Clerk SDK for enhanced features)
- RESTful API architecture with comprehensive error handling
- Monorepo structure with shared TypeScript types
- Modern development tooling (TypeScript, ESLint, Prettier, Vitest, Jest)
- Responsive UI built with React 19, Tailwind CSS, and Headless UI
- Production-ready logging with Pino
- Docker Compose infrastructure for local development

## Prerequisites

Ensure you have the following installed on your system:
- **Node.js** v18.0.0 or higher
- **npm** v9.0.0 or higher
- **Docker** v20.0.0 or higher
- **Docker Compose** v2.0.0 or higher

## Project Structure

```
ums-login/
├── apps/
│   ├── frontend/                    # React frontend application (port 5173)
│   │   ├── src/
│   │   │   ├── components/          # React components (ErrorDisplay, etc.)
│   │   │   ├── pages/               # Page components (LoginPage, SuccessPage)
│   │   │   ├── services/            # API service layer (authService)
│   │   │   ├── config/              # Frontend configuration
│   │   │   └── App.tsx
│   │   ├── tests/                   # Vitest unit tests
│   │   ├── .env.example             # Frontend environment template
│   │   └── package.json
│   └── backend/                     # Express backend API (port 3000)
│       ├── src/
│       │   ├── middleware/          # Express middleware (error handler, validation)
│       │   ├── routes/              # API route handlers
│       │   ├── services/            # Business logic (AuthOrchestrator, KeycloakService, ClerkService)
│       │   ├── config/              # Backend configuration
│       │   ├── server.ts            # Express server setup
│       │   └── index.ts             # Application entry point
│       ├── tests/                   # Jest unit tests
│       ├── .env.example             # Backend environment template
│       └── package.json
├── packages/
│   └── shared/                      # Shared TypeScript types
│       ├── src/
│       │   ├── api.ts               # API request/response types
│       │   └── user.ts              # User entity types
│       └── package.json
├── config/
│   └── keycloak/                    # Keycloak realm configuration
├── docs/                            # Project documentation (PRD, architecture)
├── .env.example                     # Root environment template (Docker variables)
├── docker-compose.yml               # Keycloak + PostgreSQL services
├── package.json                     # Root workspace configuration
└── README.md
```

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd ums-login
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy the example environment files and update with your values:

#### Root Environment (Docker Compose)

```bash
cp .env.example .env
```

This file contains Docker-related environment variables for Keycloak and PostgreSQL.

#### Backend Environment

```bash
cp apps/backend/.env.example apps/backend/.env
```

Edit `apps/backend/.env` and configure:
- `NODE_ENV`: Environment mode (development/production)
- `PORT`: Backend server port (default: 3000)
- `KEYCLOAK_URL`: Keycloak server URL (default: http://localhost:8080)
- `KEYCLOAK_REALM`: Keycloak realm name (default: ums-login)
- `KEYCLOAK_CLIENT_ID`: Keycloak client ID (configure after Keycloak setup)
- `KEYCLOAK_CLIENT_SECRET`: Keycloak client secret (configure after Keycloak setup)
- `CLERK_PUBLISHABLE_KEY`: Clerk publishable key (placeholder for now)
- `CLERK_SECRET_KEY`: Clerk secret key (placeholder for now)
- `JWT_SECRET`: Secret key for JWT token generation (change in production)
- `CORS_ORIGIN`: Frontend URL (default: http://localhost:5173)

#### Frontend Environment

```bash
cp apps/frontend/.env.example apps/frontend/.env.local
```

Edit `apps/frontend/.env.local` and configure:
- `VITE_API_URL`: Backend API URL (default: http://localhost:3000)

**Important:** All three environment files must be configured before starting the application.

### 4. Start Keycloak and PostgreSQL

```bash
docker-compose up -d
```

Wait 30-60 seconds for Keycloak to fully start up.

### 5. Configure Keycloak

#### Step 1: Access Keycloak Admin Console

1. Navigate to http://localhost:8080
2. Click "Administration Console"
3. Login with credentials:
   - Username: `admin`
   - Password: `admin`

#### Step 2: Create Realm

1. Hover over "Master" in the top-left corner
2. Click "Create Realm"
3. Enter realm name: `ums-login`
4. Click "Create"

#### Step 3: Create Client

1. In the `ums-login` realm, go to "Clients" in the left sidebar
2. Click "Create Client"
3. Configure General Settings:
   - Client type: `OpenID Connect`
   - Client ID: `ums-backend`
   - Click "Next"
4. Configure Capability config:
   - Enable "Client authentication"
   - Enable "Service accounts roles"
   - Enable "Direct access grants"
   - Click "Next"
5. Configure Login settings:
   - Leave defaults
   - Click "Save"
6. Go to the "Credentials" tab
7. Copy the "Client secret" value
8. Update your `.env` file:
   ```
   KEYCLOAK_CLIENT_ID=ums-backend
   KEYCLOAK_CLIENT_SECRET=<paste-the-copied-secret>
   ```

#### Step 4: Verify Keycloak Configuration

Ensure these environment variables are set in your `.env` file:
```bash
KEYCLOAK_URL=http://localhost:8080
KEYCLOAK_REALM=ums-login
KEYCLOAK_CLIENT_ID=ums-backend
KEYCLOAK_CLIENT_SECRET=<your-client-secret>
KEYCLOAK_ADMIN_USERNAME=admin
KEYCLOAK_ADMIN_PASSWORD=admin
```

### 6. Start the Application

Start both the backend and frontend development servers:

```bash
npm run dev
```

This will start:
- **Backend server** on http://localhost:3000
- **Frontend application** on http://localhost:5173

Alternatively, you can start them individually:

```bash
# Backend only
npm run dev:backend

# Frontend only
npm run dev:frontend
```

### 7. Verify Setup

#### Test Backend Health

Check the health endpoint:

```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2025-11-04T10:00:00.000Z"
}
```

#### Test Keycloak Integration

Run the Keycloak connection test to verify the integration:

```bash
cd apps/backend
npm run test:keycloak
```

This test will:
1. Verify connection to Keycloak server
2. Create a test user
3. Authenticate the test user
4. Validate the authentication token
5. Report success or provide troubleshooting tips

Expected output:
```
[INFO] Starting Keycloak connection test...
[INFO] Step 1: Testing Keycloak connection...
[INFO] ✓ Connection test passed
[INFO] Step 2: Creating test user...
[INFO] ✓ Test user created successfully
[INFO] Step 3: Authenticating test user...
[INFO] ✓ User authenticated successfully
[INFO] Step 4: Validating token...
[INFO] ✓ Token validated successfully
============================================================
All Keycloak integration tests passed successfully! ✓
============================================================
```

If the test fails, check:
- Keycloak is running (`docker-compose ps`)
- Environment variables in `.env` match your Keycloak configuration
- Realm name is `ums-login`
- Client ID and secret are correct

## Running the Application

Once setup is complete, follow these steps to run the application:

1. **Start Docker services** (if not already running):
   ```bash
   docker-compose up -d
   ```

2. **Start the development servers**:
   ```bash
   npm run dev
   ```

3. **Open your browser** and navigate to http://localhost:5173

4. **Test the authentication flows**:
   - Create a new account on the login page
   - Verify you're redirected to the success page
   - Try logging in with your new account

## API Documentation

The backend exposes the following REST API endpoints:

### POST /api/auth/register

Creates a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123"
}
```

**Success Response (201 Created):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "user": {
    "id": "uuid-string",
    "email": "user@example.com"
  }
}
```

**Error Responses:**
- **400 Bad Request**: Invalid email format or password too short
  ```json
  {
    "success": false,
    "error": "VALIDATION_ERROR",
    "message": "Email must be a valid email address"
  }
  ```
- **409 Conflict**: User already exists
  ```json
  {
    "success": false,
    "error": "USER_ALREADY_EXISTS",
    "message": "User already exists with this email"
  }
  ```

**Validation Rules:**
- Email: Must be a valid email format
- Password: Minimum 8 characters

---

### POST /api/auth/login

Authenticates a user and creates a session.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123"
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Login successful",
  "user": {
    "id": "uuid-string",
    "email": "user@example.com"
  }
}
```

**Response Headers:**
- `Set-Cookie`: `auth_token=<jwt-token>; HttpOnly; Secure; SameSite=Strict`

**Error Responses:**
- **401 Unauthorized**: Invalid credentials
  ```json
  {
    "success": false,
    "error": "INVALID_CREDENTIALS",
    "message": "Invalid email or password"
  }
  ```
- **400 Bad Request**: Validation error
  ```json
  {
    "success": false,
    "error": "VALIDATION_ERROR",
    "message": "Email and password are required"
  }
  ```

---

### GET /api/auth/success

Protected endpoint that validates the current session and returns user information.

**Request Headers:**
- `Cookie`: `auth_token=<jwt-token>` (automatically sent by browser)

**Success Response (200 OK):**
```json
{
  "success": true,
  "user": {
    "id": "uuid-string",
    "email": "user@example.com"
  }
}
```

**Error Response:**
- **401 Unauthorized**: Not authenticated or invalid token
  ```json
  {
    "success": false,
    "error": "UNAUTHORIZED",
    "message": "Authentication required"
  }
  ```

---

### GET /health

Health check endpoint for monitoring.

**Success Response (200 OK):**
```json
{
  "status": "ok",
  "timestamp": "2025-11-05T10:00:00.000Z"
}
```

## Manual Testing

This section provides step-by-step instructions for manually testing all system functionality.

**Note:** For detailed performance metrics and non-functional requirement (NFR) verification results, see [docs/NFR-VERIFICATION.md](docs/NFR-VERIFICATION.md).

### Prerequisites for Testing

1. All services are running (Docker, backend, frontend)
2. Fresh Keycloak instance with `ums-login` realm configured
3. Browser DevTools open (F12) for monitoring network requests

### Test Scenario 1: Complete User Registration Flow

**Objective:** Verify a new user can successfully register

1. Navigate to http://localhost:5173
2. Click "Create Account" tab
3. Enter email: `testuser@example.com`
4. Enter password: `TestPassword123`
5. Click "Create Account" button

**Expected Result:**
- Success message appears: "Account created successfully! Redirecting to login..."
- After 2 seconds, automatically redirected to success page
- Success page displays: "Welcome, testuser@example.com!"
- Network tab shows:
  - POST /api/auth/register → 201 Created
  - GET /api/auth/success → 200 OK

---

### Test Scenario 2: Duplicate Registration Prevention

**Objective:** Verify system prevents duplicate user registration

1. Navigate to http://localhost:5173
2. Click "Create Account" tab
3. Enter email: `testuser@example.com` (same as previous test)
4. Enter password: `AnyPassword123`
5. Click "Create Account" button

**Expected Result:**
- Error message appears: "User already exists with this email"
- User remains on the registration form
- Network tab shows: POST /api/auth/register → 409 Conflict

---

### Test Scenario 3: Successful Login

**Objective:** Verify user can log in with valid credentials

1. Navigate to http://localhost:5173
2. Ensure "Login" tab is selected
3. Enter email: `testuser@example.com`
4. Enter password: `TestPassword123` (password from Test Scenario 1)
5. Click "Login" button

**Expected Result:**
- Redirected to success page
- Success page displays: "Welcome, testuser@example.com!"
- Network tab shows:
  - POST /api/auth/login → 200 OK
  - Response headers include `Set-Cookie: auth_token=...`
  - GET /api/auth/success → 200 OK

---

### Test Scenario 4: Invalid Credentials

**Objective:** Verify system rejects incorrect password

1. Navigate to http://localhost:5173
2. Ensure "Login" tab is selected
3. Enter email: `testuser@example.com`
4. Enter password: `WrongPassword`
5. Click "Login" button

**Expected Result:**
- Error message appears: "Invalid email or password"
- User remains on the login form
- Network tab shows: POST /api/auth/login → 401 Unauthorized

---

### Test Scenario 5: Invalid Email Format Validation

**Objective:** Verify client-side validation for email format

1. Navigate to http://localhost:5173
2. Click "Create Account" tab
3. Enter email: `notanemail`
4. Enter password: `TestPassword123`
5. Click "Create Account" button

**Expected Result:**
- Error message appears: "Email must be a valid email address"
- No network request is made (client-side validation)

---

### Test Scenario 6: Short Password Validation

**Objective:** Verify password length requirements

1. Navigate to http://localhost:5173
2. Click "Create Account" tab
3. Enter email: `newuser@example.com`
4. Enter password: `short` (less than 8 characters)
5. Click "Create Account" button

**Expected Result:**
- Error message appears: "Password must be at least 8 characters"
- No network request is made (client-side validation)

---

### Test Scenario 7: Network Error Handling

**Objective:** Verify graceful handling of network failures

1. Stop the backend server:
   ```bash
   # In terminal where backend is running, press Ctrl+C
   ```
2. Navigate to http://localhost:5173 (frontend still running)
3. Enter valid credentials and attempt login

**Expected Result:**
- Error message appears: "Network error. Please check your connection and try again."
- User can retry after restarting backend

4. Restart backend:
   ```bash
   npm run dev:backend
   ```

---

### Test Scenario 8: Browser Refresh on Success Page

**Objective:** Verify session persistence across page refreshes

1. Complete Test Scenario 3 (successful login)
2. While on the success page (http://localhost:5173/success), press F5 to refresh
3. Observe the page behavior

**Expected Result:**
- Success page reloads successfully
- User email still displays correctly
- No redirect to login page
- Network tab shows: GET /api/auth/success → 200 OK

---

### Test Scenario 9: Direct Success Page Access (Unauthorized)

**Objective:** Verify protected route redirects unauthenticated users

1. Open a new incognito/private browser window
2. Navigate directly to http://localhost:5173/success
3. Observe the behavior

**Expected Result:**
- Error message appears: "Authentication required"
- Network tab shows: GET /api/auth/success → 401 Unauthorized

---

### Test Scenario 10: Responsive Design (Mobile)

**Objective:** Verify UI works on mobile viewport

1. Open browser DevTools (F12)
2. Enable device toolbar (Ctrl+Shift+M or Cmd+Shift+M)
3. Select "iPhone 12 Pro" or set viewport to 375px width
4. Navigate to http://localhost:5173
5. Test login form interaction

**Expected Result:**
- Form is fully visible and usable
- Buttons are touch-friendly
- No horizontal scrolling required
- Text is readable without zooming

---

### Manual Testing Checklist Summary

Use this checklist to track your testing progress:

- [ ] Test Scenario 1: Complete User Registration Flow
- [ ] Test Scenario 2: Duplicate Registration Prevention
- [ ] Test Scenario 3: Successful Login
- [ ] Test Scenario 4: Invalid Credentials
- [ ] Test Scenario 5: Invalid Email Format Validation
- [ ] Test Scenario 6: Short Password Validation
- [ ] Test Scenario 7: Network Error Handling
- [ ] Test Scenario 8: Browser Refresh on Success Page
- [ ] Test Scenario 9: Direct Success Page Access (Unauthorized)
- [ ] Test Scenario 10: Responsive Design (Mobile)

## Development Commands

```bash
# Install dependencies
npm install

# Start all services (backend + frontend)
npm run dev

# Start backend development server only
npm run dev:backend

# Start frontend development server only
npm run dev:frontend

# Run all tests
npm test

# Run frontend tests only
npm run test:frontend

# Run backend tests only
npm run test:backend

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Test Keycloak integration
cd apps/backend && npm run test:keycloak

# Run linting
npm run lint

# Format code
npm run format

# Check code formatting
npm run format:check

# Build backend
cd apps/backend && npm run build

# Build frontend
cd apps/frontend && npm run build

# Start Docker services (Keycloak + PostgreSQL)
docker-compose up -d

# Stop Docker services
docker-compose down

# View Docker service logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f keycloak
docker-compose logs -f postgres
```

## Technology Stack

- **Frontend Language**: TypeScript 5.3+
- **Frontend Framework**: React 19.1+ with React Router 7.9+
- **UI Components**: Headless UI 2.2+ (accessible unstyled components)
- **State Management**: React Context + Hooks (built-in)
- **Backend Language**: TypeScript 5.3+
- **Backend Framework**: Express.js 4.18+
- **API Style**: REST (JSON) with OpenAPI 3.0 specification
- **Database**: PostgreSQL 15.x (managed by Keycloak)
- **Authentication**: Keycloak 23.0 + Clerk SDK (@clerk/clerk-sdk-node 5.0+)
- **Frontend Testing**: Vitest 4.0+ with React Testing Library
- **Backend Testing**: Jest 30.2+ with Supertest
- **Build Tool**: Vite 7.1+ (frontend), TypeScript compiler (backend)
- **Bundler**: Vite 7.1+ with ESbuild
- **Logging**: Pino 10.1+ (structured JSON logging)
- **Styling**: Tailwind CSS 3.4+
- **Infrastructure**: Docker Compose 2.x
- **Package Manager**: npm with workspaces

## Architecture

This project follows a monorepo architecture using npm workspaces with a clear separation of concerns:

### Monorepo Structure
- **apps/backend**: Express.js REST API server handling authentication, user management, and orchestrating Keycloak/Clerk
- **apps/frontend**: React SPA with client-side routing, authentication flows, and responsive UI
- **packages/shared**: Shared TypeScript types ensuring type safety across frontend and backend

### Authentication Architecture
The system uses a dual identity provider approach:
- **Keycloak**: Primary identity provider for user storage, authentication, and token management
- **Clerk SDK**: Enhanced developer experience for user management operations
- **Backend Orchestrator**: Coordinates between Keycloak and Clerk, exposes unified REST API
- **Session Management**: JWT tokens stored in httpOnly cookies for security

### Key Design Decisions
- **Type Safety**: Shared TypeScript types in `packages/shared` prevent API contract mismatches
- **Service Layer**: Frontend never calls APIs directly; all requests go through `authService`
- **Error Handling**: Centralized error middleware normalizes all error responses
- **Stateless Backend**: JWT tokens enable horizontal scaling without session stores
- **Environment Isolation**: Separate .env files for root (Docker), backend, and frontend

## Troubleshooting

### Keycloak Connection Issues

**Problem:** Backend cannot connect to Keycloak (`ECONNREFUSED localhost:8080`)

**Solutions:**
1. Verify Keycloak is running:
   ```bash
   docker-compose ps
   ```
2. Wait 30-60 seconds after `docker-compose up` for Keycloak to fully initialize
3. Check Keycloak logs:
   ```bash
   docker-compose logs keycloak
   ```
4. Verify environment variables in `apps/backend/.env`:
   ```
   KEYCLOAK_URL=http://localhost:8080
   KEYCLOAK_REALM=ums-login
   ```

---

### Client Secret Not Found

**Problem:** `KEYCLOAK_CLIENT_SECRET` error when starting backend

**Solutions:**
1. Ensure you completed Step 5 of Keycloak configuration (created client)
2. Navigate to Keycloak Admin Console → Clients → `ums-backend` → Credentials tab
3. Copy the client secret
4. Update `apps/backend/.env`:
   ```
   KEYCLOAK_CLIENT_SECRET=<paste-secret-here>
   ```
5. Restart backend: `npm run dev:backend`

---

### Frontend Cannot Connect to Backend

**Problem:** Network errors in browser console, API calls failing

**Solutions:**
1. Verify backend is running on port 3000:
   ```bash
   curl http://localhost:3000/health
   ```
2. Check `apps/frontend/.env.local`:
   ```
   VITE_API_URL=http://localhost:3000
   ```
3. Restart frontend after changing environment variables:
   ```bash
   npm run dev:frontend
   ```
4. Check CORS configuration in `apps/backend/.env`:
   ```
   CORS_ORIGIN=http://localhost:5173
   ```

---

### Port Already in Use

**Problem:** `EADDRINUSE` error when starting backend or frontend

**Solutions:**
1. **Backend (port 3000):**
   ```bash
   # Windows
   netstat -ano | findstr :3000
   taskkill /PID <PID> /F

   # Mac/Linux
   lsof -ti:3000 | xargs kill -9
   ```

2. **Frontend (port 5173):**
   ```bash
   # Windows
   netstat -ano | findstr :5173
   taskkill /PID <PID> /F

   # Mac/Linux
   lsof -ti:5173 | xargs kill -9
   ```

3. Alternatively, change the port in environment variables

---

### Docker Compose Fails to Start

**Problem:** Keycloak or PostgreSQL containers fail to start

**Solutions:**
1. Check if ports 8080 (Keycloak) or 5432 (PostgreSQL) are already in use
2. Remove existing containers and volumes:
   ```bash
   docker-compose down -v
   docker-compose up -d
   ```
3. Check Docker logs:
   ```bash
   docker-compose logs
   ```
4. Ensure Docker Desktop is running (Windows/Mac)

---

### Test Failures

**Problem:** Jest or Vitest tests failing

**Solutions:**
1. Ensure dependencies are installed:
   ```bash
   npm install
   ```
2. Clear test cache:
   ```bash
   # Backend
   cd apps/backend && npx jest --clearCache

   # Frontend
   cd apps/frontend && npx vitest --clearCache
   ```
3. Check environment variables are set for test environment
4. Run tests with verbose output:
   ```bash
   npm test -- --verbose
   ```

---

### Build Errors

**Problem:** TypeScript compilation errors during build

**Solutions:**
1. Ensure all TypeScript dependencies are installed
2. Clear build artifacts:
   ```bash
   # Backend
   cd apps/backend && rm -rf dist

   # Frontend
   cd apps/frontend && rm -rf dist
   ```
3. Check for TypeScript version mismatches in package.json files
4. Run type checking:
   ```bash
   # Backend
   cd apps/backend && npx tsc --noEmit

   # Frontend
   cd apps/frontend && npx tsc --noEmit
   ```

## Known Issues

### Current Limitations

1. **Clerk SDK Placeholders**: The Clerk integration uses placeholder API keys. Full Clerk functionality requires valid API keys from clerk.com.

2. **No Automated E2E Tests**: The system relies on manual testing. Automated end-to-end testing with Playwright or Cypress is not included in the MVP.

3. **Session Expiration UI**: JWT tokens expire after a configured time period, but the frontend does not currently display a "session expired" warning before the token expires. Users will see "Authentication required" error on the next API call.

4. **Single Realm Limitation**: The system is configured for a single Keycloak realm (`ums-login`). Multi-tenancy would require architectural changes.

5. **No Password Reset**: Users cannot reset forgotten passwords through the UI. Password resets must be performed through Keycloak Admin Console.

6. **No Email Verification**: New user registrations do not require email verification. Email verification would need to be configured in Keycloak.

7. **Browser Compatibility**: Tested primarily on Chrome/Edge. Safari and Firefox compatibility verified at basic level but not extensively tested.

### Edge Cases

- **Concurrent Registration**: If two users attempt to register with the same email simultaneously, one will succeed and the other will receive a "User already exists" error.
- **Keycloak Downtime**: If Keycloak becomes unavailable, all authentication operations will fail. The system does not implement retry logic or circuit breakers.
- **Cookie Restrictions**: Users with strict cookie blocking settings may experience authentication issues since the system relies on httpOnly cookies.

## Future Enhancements

### Post-MVP Features

1. **Password Reset Flow**: Implement "Forgot Password" functionality with email-based reset links
2. **Email Verification**: Add email verification step during registration
3. **Remember Me**: Optional long-lived sessions for "Remember Me" checkbox
4. **User Profile Management**: Edit profile information, change password, delete account
5. **Social Login**: Add OAuth providers (Google, GitHub, etc.) through Keycloak
6. **Multi-Factor Authentication (MFA)**: Enable 2FA/MFA through Keycloak
7. **Session Management UI**: Display active sessions, allow users to revoke sessions
8. **Admin Dashboard**: Administrative interface for user management
9. **Rate Limiting**: Implement rate limiting for authentication endpoints to prevent brute force attacks
10. **Refresh Token Rotation**: Implement automatic token refresh before expiration

### Infrastructure Improvements

1. **Automated E2E Testing**: Implement Playwright or Cypress test suite
2. **CI/CD Pipeline**: GitHub Actions for automated testing, linting, and deployment
3. **Production Deployment**: Docker multi-stage builds, Kubernetes configurations
4. **Monitoring & Observability**: Datadog/New Relic integration, structured logging aggregation
5. **API Documentation**: Swagger/OpenAPI interactive documentation
6. **Performance Optimization**: Response caching, database query optimization
7. **Security Hardening**: Security headers, CSP policies, HTTPS enforcement

## Contributing

### Development Guidelines

1. **Follow Coding Standards**: See `.eslintrc.json`, `.prettierrc.json`, and `docs/architecture/coding-standards.md`
2. **Type Safety**: Always use TypeScript, never `any` type without justification
3. **Shared Types**: Define types in `packages/shared`, import from there
4. **Service Layer**: Frontend components must use `authService`, never direct API calls
5. **Error Handling**: Use centralized error handling middleware
6. **Testing**: Write unit tests for all new features
   - Frontend: Vitest + React Testing Library
   - Backend: Jest + Supertest
7. **Code Quality**: Run linting and formatting before committing:
   ```bash
   npm run lint
   npm run format:check
   ```
8. **Commit Messages**: Use conventional commit format (feat:, fix:, docs:, etc.)

### Pull Request Process

1. Create a feature branch from `main`
2. Implement changes with tests
3. Ensure all tests pass: `npm test`
4. Run linting: `npm run lint`
5. Update documentation if needed
6. Submit PR with clear description of changes
7. Address code review feedback

## License

ISC
