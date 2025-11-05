# Technical Assumptions

## Repository Structure: Monorepo

A single repository containing both frontend and backend code, organized with clear separation:
```
/
├── /frontend      # Client-side application
├── /backend       # Server-side API and auth orchestration
├── /config        # Keycloak and Clerk configuration files
├── package.json   # Root workspace configuration
└── .env.example   # Environment variable template
```

**Rationale:** Monorepo approach simplifies dependency management, enables atomic commits across frontend/backend changes, and reduces coordination overhead for this small-scale project. For BMAD code generation validation, a monorepo provides clearer structure for generated code organization.

## Service Architecture

**Keycloak Primary with Clerk UI Layer Integration:**

The system uses Keycloak as the primary identity provider for user storage and core authentication logic, with Clerk SDK providing enhanced frontend components and simplified API interface. The backend acts as an orchestration layer between Clerk SDK calls and Keycloak backend services.

**Architecture Pattern:**
- Keycloak manages user database, authentication state, and token issuance
- Clerk SDK provides frontend authentication components and developer-friendly API
- Backend translates between Clerk SDK interface and Keycloak REST API
- Unified error handling normalizes responses from both platforms

**Rationale:** This pattern leverages Keycloak's enterprise-grade identity management capabilities while benefiting from Clerk's superior developer experience and modern SDK. It demonstrates BMAD's ability to orchestrate complex multi-provider integrations while keeping the architecture conceptually clean.

**Note:** If this integration pattern proves too complex during implementation, fallback to single-provider approach (Keycloak OR Clerk) is acceptable for MVP validation goals.

## Testing Requirements

**Unit + Integration Testing** with focus on authentication flows:
- **Unit tests**: Individual function testing for validation logic, error normalization, API client methods
- **Integration tests**: End-to-end authentication flows (create account → login → success), error scenarios, Keycloak/Clerk API integration verification
- **Manual testing convenience**: BMAD-generated code should include a test script or documentation for manual validation of all acceptance criteria
- **No E2E testing framework** for MVP (no Playwright, Cypress, Selenium) - manual browser testing is sufficient for validation goals

**Rationale:** Unit + Integration testing strikes balance between validation confidence and scope control. Full E2E automation is overkill for a 2-screen MVP focused on code generation validation. Manual testing script allows quick verification of "does it work out-of-the-box" without test framework complexity.

## Additional Technical Assumptions and Requests

**Frontend Technology:**
- **Framework: React** (recommended for BMAD code generation familiarity and component-based architecture)
- **Styling: Tailwind CSS** for rapid development with utility-first approach
- **Build tool: Vite** for fast development server and modern build pipeline
- **Form handling: Native HTML5 validation + React state** (no heavy form libraries needed for 2 input fields)

**Backend Technology:**
- **Runtime: Node.js 18+ (LTS)**
- **Framework: Express.js** for REST API endpoints
- **Authentication SDKs:**
  - `@clerk/clerk-sdk-node` for Clerk integration
  - `keycloak-connect` or direct REST API for Keycloak integration
- **Environment variables: dotenv** for configuration management
- **Error handling: Custom middleware** for consistent error response formatting

**API Structure:**
- `POST /api/auth/register` - Account creation endpoint (integrates with Keycloak/Clerk)
- `POST /api/auth/login` - Authentication endpoint
- `GET /api/auth/success` - Protected route for success page (validates token)
- Error responses: Consistent JSON format `{success: false, error: {code, message}}`

**Authentication Token Strategy:**
- **JWT tokens** issued by Keycloak/Clerk
- Stored in **httpOnly cookies** for security
- Backend validates tokens on protected routes
- Token refresh strategy deferred to post-MVP

**Deployment/Environment:**
- **Local development primary target:** Must work with `npm install && npm run dev`
- **Docker Compose recommended:** Include docker-compose.yml for local Keycloak instance to simplify setup
- **Cloud deployment deferred:** Not required for MVP validation
- **Environment variables required:**
  - `KEYCLOAK_URL`, `KEYCLOAK_REALM`, `KEYCLOAK_CLIENT_ID`, `KEYCLOAK_CLIENT_SECRET`
  - `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`
  - `JWT_SECRET` (if custom token signing needed)
  - `PORT` (default 3000)

**Security Assumptions:**
- CORS configured to allow frontend-backend communication in development
- Input sanitization using validator.js or similar for email/password inputs
- Rate limiting deferred to post-MVP (acceptable risk for testing project)
- HTTPS enforced in production but HTTP acceptable for local testing

**Code Quality Expectations:**
- ESLint configuration with standard rules
- Prettier for code formatting
- Clear comments explaining Keycloak/Clerk integration points
- README with setup instructions and environment variable documentation
