# Tech Stack

This is the **DEFINITIVE technology selection** for the entire project. This table is the single source of truth - all development must use these exact versions.

## Technology Stack Table

| Category | Technology | Version | Purpose | Rationale |
|----------|-----------|---------|---------|-----------|
| **Frontend Language** | TypeScript | 5.3+ | Type-safe frontend development | Enables shared types between frontend/backend, catches errors at compile time, improves IDE support for BMAD-generated code, aligns with modern React best practices |
| **Frontend Framework** | React | 18.2+ | UI component framework | PRD-specified, excellent BMAD code generation target, hooks-based functional components simplify auth state management, massive ecosystem for troubleshooting |
| **UI Component Library** | Headless UI | 1.7+ | Accessible unstyled components | Provides accessible primitives (transitions, focus management) without imposing design, pairs perfectly with Tailwind, keeps bundle size minimal for NFR1 (<2s load) |
| **State Management** | React Context + Hooks | Built-in | Global auth state management | Sufficient for simple auth state (isAuthenticated, user email), avoids Redux/Zustand complexity for 2-screen app, reduces dependencies for "out-of-box working" goal |
| **Backend Language** | TypeScript | 5.3+ | Type-safe backend development | Consistency with frontend, shared type definitions in `/packages/shared`, compile-time error detection for API contracts, better BMAD code quality |
| **Backend Framework** | Express.js | 4.18+ | REST API server | PRD-specified, minimal boilerplate, extensive middleware ecosystem (CORS, error handling), well-documented for BMAD training data, stateless design aligns with JWT auth |
| **API Style** | REST (JSON) | OpenAPI 3.0 | Client-server communication | PRD specifies REST endpoints (`/api/auth/register`, `/api/auth/login`), simpler than GraphQL for 3 endpoints, httpOnly cookies work naturally with REST, broad compatibility |
| **Database** | PostgreSQL (via Keycloak) | 15.x | User data storage (Keycloak-managed) | Keycloak requires relational DB for user storage; Postgres is production-grade, runs in Docker Compose, zero application code needed (Keycloak manages schema) |
| **Cache** | None | N/A | Not required for MVP | Auth operations are infrequent (login once per session), premature optimization for 2-4 hour timeline, can add Redis post-MVP if token validation becomes bottleneck |
| **File Storage** | None | N/A | Not required for MVP | No file upload requirements, user profiles are email-only, deferred to post-MVP if profile photos added |
| **Authentication** | Keycloak + Clerk SDK | Keycloak 23.0<br/>@clerk/clerk-sdk-node 5.0+ | Dual identity provider integration | PRD-mandated dual provider: Keycloak handles user storage/core auth (enterprise-grade), Clerk provides SDK/DX enhancement; backend orchestrates both via REST API + SDK calls |
| **Frontend Testing** | Vitest | 1.0+ | Component unit tests | Native Vite integration (zero config), faster than Jest, compatible with React Testing Library, reduces test execution time for rapid BMAD validation cycles |
| **Backend Testing** | Jest | 29.x | API integration tests | Industry standard, excellent mocking for Keycloak/Clerk API calls, supports supertest for endpoint testing, well-documented for BMAD code generation |
| **E2E Testing** | None | N/A | Deferred to post-MVP | PRD explicitly excludes E2E frameworks (Playwright, Cypress), manual browser testing sufficient for validation, avoids test framework complexity for MVP timeline |
| **Build Tool** | npm scripts | Built-in | Task automation | No need for Gulp/Grunt for simple `dev`, `build`, `test` commands; npm workspaces handle multi-package coordination; reduces tooling complexity |
| **Bundler** | Vite | 5.0+ | Frontend build/dev server | PRD-specified, instant HMR meets NFR1 (fast dev experience), optimized production builds, ESbuild-powered for speed, excellent TypeScript support |
| **IaC Tool** | Docker Compose | 2.x | Local infrastructure orchestration | PRD-recommended for Keycloak deployment, declarative container management, ensures consistent Keycloak+Postgres environment, single `docker-compose up` command |
| **CI/CD** | None (manual) | N/A | Deferred to post-MVP | Local validation project doesn't require automated pipelines, manual `npm install && npm run dev` testing sufficient for BMAD validation goals, GitHub Actions can be added later |
| **Monitoring** | None (console.log) | N/A | Basic logging for MVP | Console output sufficient for development debugging, structured logging (Datadog, Sentry) deferred to production deployment, keeps dependencies minimal |
| **Logging** | Pino | 8.x | Structured JSON logging | Fast, low-overhead logger for Express middleware, JSON output enables future log aggregation, better than console.log for production-readiness, widely adopted in Node ecosystem |
| **CSS Framework** | Tailwind CSS | 3.4+ | Utility-first styling | PRD-specified, rapid UI development without custom CSS files, responsive design utilities meet NFR5 (mobile+desktop), excellent BMAD code generation target (clear class semantics) |

---
