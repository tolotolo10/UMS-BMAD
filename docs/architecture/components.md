# Components

Based on the architectural patterns, tech stack, and data models, the system is organized into clear frontend and backend components with well-defined interfaces.

## Frontend Components

### LoginPage Component

**Responsibility:** Primary user interface for authentication (combines registration and login functionality on single page per PRD design goals)

**Key Interfaces:**
- Exposes: React component `<LoginPage />` with no props (route-mounted)
- Consumes: `AuthService.register()`, `AuthService.login()` for API calls
- Consumes: `ErrorDisplay` component for error rendering
- Consumes: `useNavigate()` from React Router for success redirect

**Dependencies:**
- AuthService (API client)
- ErrorDisplay component
- React Router (navigation)
- React Context (auth state)

**Technology Stack:**
- React 18 functional component with hooks (`useState`, `useContext`)
- Tailwind CSS for styling
- HTML5 form validation (email format, password length)
- Headless UI for accessible transitions

---

### SuccessPage Component

**Responsibility:** Protected route displaying authentication success confirmation and user email (FR5 requirement)

**Key Interfaces:**
- Exposes: React component `<SuccessPage />` with no props (route-mounted)
- Consumes: `AuthService.validateSession()` to fetch authenticated user details
- Consumes: `useNavigate()` to redirect to login if unauthorized

**Dependencies:**
- AuthService (session validation)
- React Router (navigation, protected route)
- React Context (auth state)

**Technology Stack:**
- React 18 functional component with `useEffect` for session check on mount
- Tailwind CSS for centered layout
- Conditional rendering based on auth state

---

### AuthContext Component

**Responsibility:** Global authentication state management using React Context API (stores `isAuthenticated`, `user`, `loading` state)

**Key Interfaces:**
- Exposes: `AuthProvider` component wrapping app root
- Exposes: `useAuth()` hook returning `{ isAuthenticated, user, loading, login, logout, register }`
- Consumes: AuthService for API operations

**Dependencies:**
- AuthService (API client)
- React Context + useReducer for state management

**Technology Stack:**
- React Context API with `createContext`
- Custom hook pattern (`useAuth`)
- TypeScript for type-safe context value

---

### ErrorDisplay Component

**Responsibility:** Reusable UI component for displaying error messages with appropriate styling and dismissal (implements FR6 error display requirement)

**Key Interfaces:**
- Exposes: React component `<ErrorDisplay error={ApiError} onDismiss={() => void} />`
- Consumes: `ApiError` type from shared package

**Dependencies:**
- Headless UI Transition component for fade-in/fade-out
- Tailwind CSS for red error styling

**Technology Stack:**
- React functional component with props
- Headless UI for accessible animations
- Auto-dismiss timer (5 seconds) using `useEffect`

---

### AuthService (Frontend)

**Responsibility:** Frontend API client abstracting authentication HTTP requests to backend (implements BFF pattern consumption)

**Key Interfaces:**
- Exposes: `register(email, password): Promise<AuthResponse>`
- Exposes: `login(email, password): Promise<AuthResponse>`
- Exposes: `validateSession(): Promise<{user: {email: string}}>`
- Consumes: Backend REST API endpoints (`/api/auth/*`)

**Dependencies:**
- Fetch API (or Axios) with `credentials: 'include'` for cookie support
- Shared types (`RegisterRequest`, `LoginRequest`, `AuthResponse`, `ErrorResponse`)

**Technology Stack:**
- TypeScript class or module with async methods
- Environment variable `VITE_API_URL` for backend base URL
- Error transformation from HTTP responses to `ApiError` objects

---

## Backend Components

### Express Server (Main)

**Responsibility:** Application entry point, initializes middleware stack, mounts routes, starts HTTP server

**Key Interfaces:**
- Exposes: HTTP server listening on port 3000
- Mounts: `/api/auth` routes
- Configures: CORS, JSON parsing, cookie parser, error handler middleware

**Dependencies:**
- Express framework
- Route modules (AuthRouter)
- Middleware (CORS, errorHandler)
- Environment configuration (dotenv)

**Technology Stack:**
- Express.js with TypeScript
- Middleware: `cors`, `express.json()`, `cookie-parser`
- Pino logger for structured logging
- Graceful shutdown handling (SIGTERM)

---

### Auth Router

**Responsibility:** Express router defining authentication endpoints (POST /register, POST /login, GET /success)

**Key Interfaces:**
- Exposes: Express Router with 3 routes
- Consumes: AuthOrchestrator service for business logic
- Consumes: TokenValidator middleware for protected routes

**Dependencies:**
- AuthOrchestrator (service layer)
- TokenValidator middleware
- Express Request/Response/NextFunction types

**Technology Stack:**
- Express Router
- Async route handlers with try-catch error propagation
- Input validation middleware (express-validator)

---

### AuthService

**Responsibility:** Core business logic for authentication (manages user operations via Keycloak, implements error normalization)

**Key Interfaces:**
- Exposes: `registerUser(email, password): Promise<{user: User, token: string}>`
- Exposes: `loginUser(email, password): Promise<{user: User, token: string}>`
- Exposes: `validateToken(token: string): Promise<User>`
- Consumes: KeycloakService

**Dependencies:**
- KeycloakService (identity provider)
- TokenGenerator utility (JWT signing)
- ErrorNormalizer utility (Keycloak error translation)

**Technology Stack:**
- TypeScript service class
- Implements Repository pattern abstraction
- Authentication logic: validates inputs, calls KeycloakService, generates JWT tokens
- Error mapping table (Keycloak error codes → ApiError codes)

---

### KeycloakService

**Responsibility:** Integration with Keycloak Admin API for user management (create user, authenticate user, validate token)

**Key Interfaces:**
- Exposes: `createUser(email, password): Promise<{userId: string, email: string}>`
- Exposes: `authenticateUser(email, password): Promise<{userId: string, email: string, token: string}>`
- Exposes: `getUserById(userId: string): Promise<User>`
- Consumes: Keycloak REST API (http://localhost:8080)

**Dependencies:**
- `@keycloak/keycloak-admin-client` or native fetch for REST API
- Environment variables: `KEYCLOAK_URL`, `KEYCLOAK_REALM`, `KEYCLOAK_CLIENT_ID`, `KEYCLOAK_CLIENT_SECRET`

**Technology Stack:**
- TypeScript class with async methods
- HTTP client for Keycloak Admin API
- Error handling for Keycloak-specific error codes (409 user exists, 401 invalid credentials)
- Connection pooling for API calls

---

### ErrorHandler Middleware

**Responsibility:** Centralized Express error handling middleware that normalizes all errors to `ErrorResponse` format (implements FR6 error message standardization)

**Key Interfaces:**
- Exposes: Express error middleware `(err, req, res, next) => void`
- Consumes: Error objects from any source (Keycloak, Clerk, validation, application)
- Emits: HTTP responses with `ErrorResponse` JSON body

**Dependencies:**
- Shared types (`ErrorResponse`, `ApiError`)
- Pino logger for error logging
- Error mapping configuration

**Technology Stack:**
- Express error middleware (4-argument signature)
- Error code mapping table (e.g., ValidationError → 400, UserExistsError → 409)
- Timestamp generation (ISO 8601)
- Request ID correlation (from req.id if available)

---

### TokenValidator Middleware

**Responsibility:** Express middleware protecting routes by validating JWT tokens from httpOnly cookies

**Key Interfaces:**
- Exposes: Express middleware `(req, res, next) => void`
- Consumes: `auth_token` cookie from request
- Extends: Express Request with `req.user` property

**Dependencies:**
- `jsonwebtoken` library for JWT verification
- Environment variable: `JWT_SECRET`
- Shared types (`AuthToken`, `User`)

**Technology Stack:**
- Express middleware
- JWT verification with `jwt.verify()`
- Cookie extraction using `cookie-parser`
- Error throwing for missing/invalid tokens (caught by ErrorHandler)

---

## Component Diagrams

```mermaid
graph TB
    subgraph "Frontend (React App)"
        LoginPage[LoginPage Component]
        SuccessPage[SuccessPage Component]
        AuthContext[AuthContext Provider]
        ErrorDisplay[ErrorDisplay Component]
        AuthServiceFE[AuthService Client]
    end

    subgraph "Backend (Express API)"
        ExpressServer[Express Server]
        AuthRouter[Auth Router]
        AuthSvc[AuthService]
        KeycloakSvc[KeycloakService]
        ErrorHandler[ErrorHandler Middleware]
        TokenValidator[TokenValidator Middleware]
    end

    subgraph "External Services"
        Keycloak[Keycloak API]
    end

    LoginPage --> AuthServiceFE
    LoginPage --> ErrorDisplay
    LoginPage --> AuthContext
    SuccessPage --> AuthServiceFE
    SuccessPage --> AuthContext
    AuthContext --> AuthServiceFE

    AuthServiceFE -->|HTTP POST/GET| AuthRouter

    ExpressServer --> AuthRouter
    ExpressServer --> ErrorHandler
    AuthRouter --> TokenValidator
    AuthRouter --> AuthSvc
    AuthRouter --> ErrorHandler

    AuthSvc --> KeycloakSvc

    KeycloakSvc -->|REST API| Keycloak

    style LoginPage fill:#61dafb
    style SuccessPage fill:#61dafb
    style AuthContext fill:#61dafb
    style AuthSvc fill:#68a063
    style KeycloakSvc fill:#4d4d4d
```

---
