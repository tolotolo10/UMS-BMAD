# API Specification

## REST API Specification

```yaml
openapi: 3.0.0
info:
  title: UMS Login Authentication API
  version: 1.0.0
  description: |
    REST API for UMS Login authentication system. Provides user registration,
    login, and session validation endpoints with Keycloak/Clerk integration.

    **Authentication:** JWT tokens stored in httpOnly cookies (cookie name: `auth_token`)

    **Error Handling:** All errors return ErrorResponse format with specific error codes (FR6)

    **CORS:** Configured to allow frontend origin (http://localhost:5173) with credentials

  contact:
    name: UMS Login API Support
    email: support@example.com

servers:
  - url: http://localhost:3000
    description: Local development server
  - url: http://localhost:3000/api
    description: Local development API base path

tags:
  - name: Authentication
    description: User authentication operations (registration, login, session validation)

paths:
  /api/auth/register:
    post:
      tags:
        - Authentication
      summary: Register new user account
      description: |
        Creates a new user account with email and password. Registers user in both
        Keycloak and Clerk identity providers (dual-provider orchestration).

        **Validation:**
        - Email must be valid format (RFC 5322)
        - Password must be at least 8 characters (FR1)
        - Email must not already exist (returns 409 if duplicate)

        **Success:** Returns 201 with user details and sets httpOnly auth cookie

        **Errors:**
        - 400: Invalid email format or password too short
        - 409: User already exists
        - 500: Network error or provider failure

      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/RegisterRequest'
            examples:
              validRegistration:
                summary: Valid registration request
                value:
                  email: user@example.com
                  password: securePassword123

      responses:
        '201':
          description: Account created successfully
          headers:
            Set-Cookie:
              description: httpOnly authentication cookie
              schema:
                type: string
                example: auth_token=eyJhbGc...; Path=/; HttpOnly; Secure; SameSite=Strict
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/AuthResponse'
              examples:
                successfulRegistration:
                  summary: Successful account creation
                  value:
                    success: true
                    message: Account created successfully
                    user:
                      id: usr_2b3c4d5e6f7g8h9i
                      email: user@example.com

        '400':
          description: Validation error (invalid email or short password)
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
              examples:
                invalidEmail:
                  summary: Invalid email format
                  value:
                    success: false
                    error:
                      code: INVALID_EMAIL
                      message: Invalid email format
                      timestamp: '2025-11-04T10:30:00Z'
                invalidPassword:
                  summary: Password too short
                  value:
                    success: false
                    error:
                      code: INVALID_PASSWORD
                      message: Password must be at least 8 characters
                      timestamp: '2025-11-04T10:30:00Z'

        '409':
          description: User already exists
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
              examples:
                userExists:
                  summary: Duplicate email
                  value:
                    success: false
                    error:
                      code: USER_EXISTS
                      message: User already exists
                      timestamp: '2025-11-04T10:30:00Z'

        '500':
          description: Network error or provider failure
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
              examples:
                networkError:
                  summary: Connection failure
                  value:
                    success: false
                    error:
                      code: NETWORK_ERROR
                      message: Network error - please try again
                      timestamp: '2025-11-04T10:30:00Z'

  /api/auth/login:
    post:
      tags:
        - Authentication
      summary: Authenticate user credentials
      description: |
        Authenticates existing user with email and password. Validates credentials
        against Keycloak and Clerk identity providers.

        **Success:** Returns 200 with user details and sets httpOnly auth cookie

        **Errors:**
        - 400: Invalid email format
        - 401: Invalid credentials
        - 404: User not found
        - 500: Network error or provider failure

      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/LoginRequest'
            examples:
              validLogin:
                summary: Valid login request
                value:
                  email: user@example.com
                  password: securePassword123

      responses:
        '200':
          description: Login successful
          headers:
            Set-Cookie:
              description: httpOnly authentication cookie
              schema:
                type: string
                example: auth_token=eyJhbGc...; Path=/; HttpOnly; Secure; SameSite=Strict
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/AuthResponse'
              examples:
                successfulLogin:
                  summary: Successful authentication
                  value:
                    success: true
                    message: Login successful
                    user:
                      id: usr_2b3c4d5e6f7g8h9i
                      email: user@example.com

        '401':
          description: Invalid credentials
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
              examples:
                invalidCredentials:
                  summary: Wrong password
                  value:
                    success: false
                    error:
                      code: INVALID_CREDENTIALS
                      message: Invalid credentials
                      timestamp: '2025-11-04T10:30:00Z'

        '404':
          description: User not found
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
              examples:
                userNotFound:
                  summary: Email not registered
                  value:
                    success: false
                    error:
                      code: USER_NOT_FOUND
                      message: User not found
                      timestamp: '2025-11-04T10:30:00Z'

        '500':
          description: Network error or provider failure
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'

  /api/auth/success:
    get:
      tags:
        - Authentication
      summary: Validate authentication session (protected route)
      description: |
        Protected endpoint that validates authentication token and returns user details.
        Used by success page to verify authentication and display user email.

        **Authentication Required:** Must have valid auth_token cookie

        **Success:** Returns 200 with user details

        **Errors:**
        - 401: Missing, invalid, or expired token

      security:
        - cookieAuth: []

      responses:
        '200':
          description: Valid session
          content:
            application/json:
              schema:
                type: object
                properties:
                  success:
                    type: boolean
                    example: true
                  user:
                    type: object
                    properties:
                      email:
                        type: string
                        format: email
                        example: user@example.com
              examples:
                validSession:
                  summary: Authenticated user
                  value:
                    success: true
                    user:
                      email: user@example.com

        '401':
          description: Unauthorized (missing, invalid, or expired token)
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
              examples:
                missingToken:
                  summary: No auth cookie
                  value:
                    success: false
                    error:
                      code: UNAUTHORIZED
                      message: Authentication required
                      timestamp: '2025-11-04T10:30:00Z'
                invalidToken:
                  summary: Invalid or expired token
                  value:
                    success: false
                    error:
                      code: UNAUTHORIZED
                      message: Invalid or expired token
                      timestamp: '2025-11-04T10:30:00Z'

components:
  securitySchemes:
    cookieAuth:
      type: apiKey
      in: cookie
      name: auth_token
      description: JWT token stored in httpOnly cookie

  schemas:
    RegisterRequest:
      type: object
      required:
        - email
        - password
      properties:
        email:
          type: string
          format: email
          description: User's email address (must be valid format)
          example: user@example.com
        password:
          type: string
          format: password
          minLength: 8
          description: User's password (minimum 8 characters)
          example: securePassword123

    LoginRequest:
      type: object
      required:
        - email
        - password
      properties:
        email:
          type: string
          format: email
          description: User's email address
          example: user@example.com
        password:
          type: string
          format: password
          description: User's password
          example: securePassword123

    AuthResponse:
      type: object
      required:
        - success
        - message
        - user
      properties:
        success:
          type: boolean
          enum: [true]
          description: Always true for success responses
        message:
          type: string
          description: User-friendly success message
          example: Account created successfully
        user:
          type: object
          required:
            - id
            - email
          properties:
            id:
              type: string
              description: Unique user identifier from identity provider
              example: usr_2b3c4d5e6f7g8h9i
            email:
              type: string
              format: email
              description: User's email address
              example: user@example.com

    ErrorResponse:
      type: object
      required:
        - success
        - error
      properties:
        success:
          type: boolean
          enum: [false]
          description: Always false for error responses
        error:
          $ref: '#/components/schemas/ApiError'

    ApiError:
      type: object
      required:
        - code
        - message
        - timestamp
      properties:
        code:
          type: string
          description: Machine-readable error code
          enum:
            - USER_EXISTS
            - INVALID_CREDENTIALS
            - INVALID_EMAIL
            - INVALID_PASSWORD
            - NETWORK_ERROR
            - REGISTRATION_FAILED
            - LOGIN_FAILED
            - UNAUTHORIZED
            - USER_NOT_FOUND
          example: USER_EXISTS
        message:
          type: string
          description: User-friendly error message for display
          example: User already exists
        details:
          type: object
          additionalProperties: true
          description: Optional additional context (not shown to user)
        timestamp:
          type: string
          format: date-time
          description: ISO 8601 timestamp of error occurrence
          example: '2025-11-04T10:30:00Z'
        requestId:
          type: string
          description: Optional correlation ID for debugging
          example: req_abc123xyz
```

---
