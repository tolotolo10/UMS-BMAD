# External APIs

The UMS Login system integrates with Keycloak (self-hosted) as the identity provider for all user management and authentication operations.

## Keycloak Identity Provider API

- **Purpose:** Primary identity provider for user storage, authentication, and token issuance. Handles core user database and serves as source of truth for user records.

- **Documentation:** https://www.keycloak.org/docs/latest/server_admin/ (Admin REST API), https://www.keycloak.org/docs-api/latest/rest-api/

- **Base URL(s):**
  - Local development: `http://localhost:8080`
  - Admin API base: `http://localhost:8080/admin/realms/{realm-name}`
  - Token endpoint: `http://localhost:8080/realms/{realm-name}/protocol/openid-connect/token`

- **Authentication:**
  - **Admin API:** OAuth2 Client Credentials flow using `KEYCLOAK_CLIENT_ID` and `KEYCLOAK_CLIENT_SECRET`
  - **User Authentication:** Direct Grant (Resource Owner Password Credentials) for login flow
  - **Admin Access Token:** Required for user management operations (create user, get user details)
  - **Token Refresh:** Admin tokens expire after 60 seconds (default), require refresh or re-authentication

- **Rate Limits:**
  - Self-hosted in Docker - **no rate limits** (unlimited requests)
  - Performance considerations: Local Keycloak can handle 100+ req/sec on standard dev machine
  - Network latency: ~5-10ms for local Docker container calls

**Key Endpoints Used:**

- `POST /admin/realms/{realm}/users` - Create new user account
  - **Purpose:** Register new user during account creation flow
  - **Request Body:** `{ "username": "email@example.com", "email": "email@example.com", "enabled": true, "credentials": [{"type": "password", "value": "password", "temporary": false}] }`
  - **Response:** 201 Created with `Location` header containing user ID
  - **Error Codes:** 409 Conflict (user exists), 400 Bad Request (invalid email)

- `POST /realms/{realm}/protocol/openid-connect/token` - Authenticate user and obtain access token
  - **Purpose:** Validate user credentials during login flow
  - **Request Body:** `grant_type=password&username=email@example.com&password=password&client_id={client_id}&client_secret={client_secret}`
  - **Response:** `{ "access_token": "eyJhbGc...", "token_type": "Bearer", "expires_in": 300 }`
  - **Error Codes:** 401 Unauthorized (invalid credentials), 400 Bad Request (missing parameters)

- `GET /admin/realms/{realm}/users/{user-id}` - Retrieve user details by ID
  - **Purpose:** Fetch user information for session validation
  - **Response:** `{ "id": "uuid", "username": "email@example.com", "email": "email@example.com", "enabled": true }`
  - **Error Codes:** 404 Not Found (user doesn't exist), 401 Unauthorized (invalid admin token)

- `GET /admin/realms/{realm}/users?email={email}` - Search user by email
  - **Purpose:** Check if user exists before registration
  - **Response:** Array of users matching email (empty array if not found)
  - **Error Codes:** 401 Unauthorized (invalid admin token)

- `POST /admin/realms/{realm}/protocol/openid-connect/token` - Obtain admin access token
  - **Purpose:** Authenticate backend service for admin API operations
  - **Request Body:** `grant_type=client_credentials&client_id={client_id}&client_secret={client_secret}`
  - **Response:** `{ "access_token": "eyJhbGc...", "expires_in": 60 }`

**Integration Notes:**

- **Docker Compose Setup:** Keycloak runs in Docker container with PostgreSQL database. Container must be started before backend server: `docker-compose up -d keycloak`

- **Realm Configuration:** Requires manual realm setup on first run:
  1. Access Keycloak admin console: `http://localhost:8080`
  2. Login with admin credentials (from docker-compose.yml)
  3. Create realm (e.g., "ums-login")
  4. Create client with Client Credentials enabled
  5. Copy client ID and secret to `.env` file

- **Error Handling:** Keycloak returns detailed error responses. The AuthOrchestrator normalizes these to `ApiError` format:
  - `409 Conflict` → `USER_EXISTS`
  - `401 Unauthorized` → `INVALID_CREDENTIALS`
  - `400 Bad Request` (invalid email) → `INVALID_EMAIL`
  - Network errors → `NETWORK_ERROR`

- **Token Management:** Keycloak issues JWT tokens. The backend can either:
  - **Option A (Recommended):** Use Keycloak's access token directly, validate via Keycloak's introspection endpoint
  - **Option B:** Issue custom JWT signed with `JWT_SECRET`, store Keycloak user ID in payload

- **User ID Format:** Keycloak uses UUID format for user IDs (e.g., `a1b2c3d4-e5f6-7890-abcd-ef1234567890`)

---
