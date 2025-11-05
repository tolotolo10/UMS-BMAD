# Core Workflows

These sequence diagrams illustrate key system workflows showing component interactions, including frontend, backend, and external API integrations.

## Workflow 1: User Registration Flow

**Description:** New user creates account with email and password. System validates inputs, creates user in Keycloak, and returns success.

```mermaid
sequenceDiagram
    actor User
    participant LoginPage
    participant AuthService
    participant AuthRouter
    participant AuthService_BE as AuthService (Backend)
    participant KeycloakService
    participant Keycloak
    participant ErrorHandler

    User->>LoginPage: Enter email/password, click "Create Account"
    LoginPage->>LoginPage: Client-side validation (email format, password length)

    alt Validation fails
        LoginPage->>User: Display validation error ("Invalid email" or "Password too short")
    else Validation passes
        LoginPage->>AuthService: register(email, password)
        AuthService->>AuthRouter: POST /api/auth/register {email, password}
        AuthRouter->>AuthRouter: Input validation (express-validator)

        alt Server validation fails
            AuthRouter->>ErrorHandler: ValidationError
            ErrorHandler->>AuthService: 400 {error: INVALID_EMAIL/INVALID_PASSWORD}
            AuthService->>LoginPage: Error response
            LoginPage->>User: Display error message
        else Validation passes
            AuthRouter->>AuthService_BE: registerUser(email, password)

            Note over AuthService_BE: Check if user exists
            AuthService_BE->>KeycloakService: getUserByEmail(email)
            KeycloakService->>Keycloak: GET /admin/realms/{realm}/users?email={email}
            Keycloak-->>KeycloakService: User array (empty or existing)
            KeycloakService-->>AuthService_BE: User exists or null

            alt User already exists
                AuthService_BE->>ErrorHandler: UserExistsError
                ErrorHandler->>AuthService: 409 {error: USER_EXISTS}
                AuthService->>LoginPage: Error response
                LoginPage->>User: "User already exists"
            else User doesn't exist - Create in Keycloak
                AuthService_BE->>KeycloakService: createUser(email, password)
                KeycloakService->>Keycloak: POST /admin/realms/{realm}/users
                Keycloak-->>KeycloakService: 201 Created (Location header with user ID)
                KeycloakService-->>AuthService_BE: {userId: "uuid", email}

                Note over AuthService_BE: Generate JWT token
                AuthService_BE->>AuthService_BE: generateToken(userId, email)
                AuthService_BE-->>AuthRouter: {user: {id, email}, token}

                AuthRouter->>AuthRouter: Set httpOnly cookie (auth_token)
                AuthRouter-->>AuthService: 201 {success: true, user: {id, email}}
                AuthService-->>LoginPage: Success response
                LoginPage->>User: "Account created successfully!"
            end
        end
    end
```

---

## Workflow 2: User Login Flow

**Description:** Returning user authenticates with email/password. System validates credentials via Keycloak, generates JWT, and redirects to success page.

```mermaid
sequenceDiagram
    actor User
    participant LoginPage
    participant AuthService
    participant AuthRouter
    participant AuthService_BE as AuthService (Backend)
    participant KeycloakService
    participant Keycloak
    participant SuccessPage

    User->>LoginPage: Enter email/password, click "Login"
    LoginPage->>LoginPage: Client-side validation

    alt Validation fails
        LoginPage->>User: Display validation error
    else Validation passes
        LoginPage->>AuthService: login(email, password)
        AuthService->>AuthRouter: POST /api/auth/login {email, password}
        AuthRouter->>AuthService_BE: loginUser(email, password)

        AuthService_BE->>KeycloakService: authenticateUser(email, password)
        KeycloakService->>Keycloak: POST /realms/{realm}/protocol/openid-connect/token<br/>(grant_type=password)

        alt Invalid credentials
            Keycloak-->>KeycloakService: 401 Unauthorized
            KeycloakService-->>AuthService_BE: InvalidCredentialsError
            AuthService_BE-->>AuthRouter: Error
            AuthRouter->>AuthRouter: ErrorHandler normalizes error
            AuthRouter-->>AuthService: 401 {error: INVALID_CREDENTIALS}
            AuthService->>LoginPage: Error response
            LoginPage->>User: "Invalid credentials"
        else Valid credentials
            Keycloak-->>KeycloakService: 200 {access_token, expires_in}
            KeycloakService->>Keycloak: GET /admin/realms/{realm}/users/{user-id}
            Keycloak-->>KeycloakService: User object
            KeycloakService-->>AuthService_BE: {userId, email, keycloakToken}

            Note over AuthService_BE: Generate application JWT
            AuthService_BE->>AuthService_BE: generateToken(userId, email)
            AuthService_BE-->>AuthRouter: {user: {id, email}, token}

            AuthRouter->>AuthRouter: Set httpOnly cookie (auth_token=JWT)
            AuthRouter-->>AuthService: 200 {success: true, user: {id, email}}
            AuthService-->>LoginPage: Success response
            LoginPage->>LoginPage: Update AuthContext (setUser, setAuthenticated)
            LoginPage->>SuccessPage: Navigate to /success
            SuccessPage->>User: Display "Login Successful" + email
        end
    end
```

---

## Workflow 3: Success Page Session Validation Flow

**Description:** User accesses protected success page. Frontend validates session by calling backend, which verifies JWT token and returns user details.

```mermaid
sequenceDiagram
    actor User
    participant SuccessPage
    participant AuthService
    participant AuthRouter
    participant TokenValidator
    participant Browser

    User->>SuccessPage: Navigate to /success
    SuccessPage->>SuccessPage: useEffect on component mount
    SuccessPage->>AuthService: validateSession()

    Note over AuthService,Browser: Browser automatically sends auth_token cookie
    AuthService->>AuthRouter: GET /api/auth/success<br/>(with cookie: auth_token=JWT)

    AuthRouter->>TokenValidator: Middleware validates token
    TokenValidator->>TokenValidator: Extract token from cookie

    alt Token missing
        TokenValidator-->>AuthRouter: 401 Unauthorized
        AuthRouter-->>AuthService: {error: UNAUTHORIZED}
        AuthService-->>SuccessPage: Error response
        SuccessPage->>SuccessPage: Navigate to / (login page)
        SuccessPage->>User: Redirect to login
    else Token present
        TokenValidator->>TokenValidator: jwt.verify(token, JWT_SECRET)

        alt Token invalid or expired
            TokenValidator-->>AuthRouter: 401 Unauthorized (invalid/expired)
            AuthRouter-->>AuthService: {error: UNAUTHORIZED}
            AuthService-->>SuccessPage: Error response
            SuccessPage->>SuccessPage: Navigate to / (login page)
            SuccessPage->>User: Redirect to login
        else Token valid
            TokenValidator->>TokenValidator: Decode payload {userId, email}
            TokenValidator->>AuthRouter: Attach user to req.user
            AuthRouter->>AuthRouter: Extract email from req.user
            AuthRouter-->>AuthService: 200 {success: true, user: {email}}
            AuthService-->>SuccessPage: Success response
            SuccessPage->>User: Display "Login Successful" + {email}
        end
    end
```

---

## Workflow 4: Error Handling and Normalization Flow

**Description:** Shows how errors from different sources (Keycloak, validation) are normalized to consistent `ErrorResponse` format.

```mermaid
sequenceDiagram
    participant Source as Error Source<br/>(Keycloak/Validation)
    participant Service as Service Layer<br/>(KeycloakService)
    participant AuthService_BE as AuthService
    participant Router as AuthRouter
    participant ErrorHandler as ErrorHandler Middleware
    participant Frontend as Frontend (AuthService)
    participant UI as UI Component

    Note over Source,UI: Example: Keycloak user creation fails (409 Conflict)

    Source->>Service: HTTP 409 Conflict<br/>{error: "User exists or is being created"}
    Service->>Service: Detect Keycloak error pattern
    Service->>AuthService_BE: throw new UserExistsError(email)
    AuthService_BE->>Router: Error propagates (no catch)
    Router->>ErrorHandler: Express error middleware catches error

    ErrorHandler->>ErrorHandler: Identify error type (UserExistsError)
    ErrorHandler->>ErrorHandler: Map to ApiError format
    ErrorHandler->>ErrorHandler: Create ErrorResponse:<br/>{<br/>  success: false,<br/>  error: {<br/>    code: "USER_EXISTS",<br/>    message: "User already exists",<br/>    timestamp: "2025-11-04T...",<br/>    details: {email}<br/>  }<br/>}
    ErrorHandler->>ErrorHandler: Log error with Pino logger
    ErrorHandler-->>Frontend: HTTP 409 + ErrorResponse JSON

    Frontend->>Frontend: Detect success: false
    Frontend->>Frontend: Extract error.message
    Frontend-->>UI: Return error object
    UI->>UI: Pass to ErrorDisplay component
    UI->>UI: Render error: "User already exists"<br/>(red toast, 5s auto-dismiss)

    Note over Source,UI: Error Mapping Examples
    Note over ErrorHandler: Keycloak 409 → USER_EXISTS<br/>Keycloak 401 → INVALID_CREDENTIALS<br/>Keycloak 400 → INVALID_EMAIL<br/>Validation failure → INVALID_EMAIL/INVALID_PASSWORD<br/>Network timeout → NETWORK_ERROR
```

---
