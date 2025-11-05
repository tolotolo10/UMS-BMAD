# High Level Architecture

## Technical Summary

UMS Login implements a **monolithic monorepo architecture with Keycloak identity provider integration**, deployed initially to local development environments with future containerized cloud deployment capabilities. The system uses **React with TypeScript** for the frontend, **Node.js with Express** for the backend API, and integrates **Keycloak as the identity provider** for user management and authentication.

The architecture follows a **stateless authentication pattern** using JWT tokens, with the backend Express server providing authentication services that manage user operations via Keycloak's REST API. Frontend and backend communicate via RESTful JSON API with httpOnly cookie-based token management for security. The entire system is designed for **single-command deployment** (`npm install && npm run dev`) to validate BMAD's code generation capability, with Docker Compose managing the local Keycloak instance.

This minimal yet production-capable architecture achieves the PRD's core goal: a functional authentication system that works out-of-the-box without code modifications, demonstrating BMAD's code generation quality with a clean, single-provider authentication implementation.

## Platform and Infrastructure Choice

Based on the PRD requirements emphasizing local development and out-of-the-box functionality, I'm recommending a **containerized local-first** approach with optional cloud deployment:

### Option Analysis

**Option 1: Local Development with Docker + Optional Vercel/Railway Deployment** ✅ **RECOMMENDED**
- **Pros:** Meets NFR10 (works out-of-box), zero hosting costs for validation, Docker ensures consistency, trivial deployment to Vercel (frontend) + Railway (backend) if demo needed
- **Cons:** Requires Docker installed, local Keycloak needs port management
- **Rationale:** Aligns perfectly with "local development primary target" and "must work with `npm install && npm run dev`" requirements

**Option 2: Full Cloud Stack (Vercel + Supabase + Hosted Keycloak)**
- **Pros:** No local infrastructure, always accessible for demos
- **Cons:** Breaks "out-of-box" requirement (needs cloud account setup), introduces external dependencies, defeats BMAD validation purpose
- **Rationale:** Over-engineered for validation project

**Option 3: All-Local No Docker**
- **Pros:** Simplest possible setup
- **Cons:** Keycloak installation extremely complex without Docker, inconsistent environments across dev machines
- **Rationale:** Not viable due to Keycloak complexity

### Final Decision

**Platform:** Local Development (Docker Compose)
**Key Services:**
- Docker Compose (Keycloak 23.0 container, PostgreSQL for Keycloak)
- Node.js 18+ runtime (frontend & backend)

**Deployment Host and Regions:**
- Primary: `localhost` (development)
- Optional: Vercel (frontend CDN), Railway/Render (backend API) - US region
- Keycloak: Docker container on `localhost:8080`

## Repository Structure

**Structure:** Monorepo
**Monorepo Tool:** npm workspaces (built-in, no additional tooling)
**Package Organization:** Apps-and-packages pattern with shared types

The monorepo uses **npm workspaces** rather than heavyweight tools (Turborepo, Nx) for the following reasons:
- **Simplicity:** Built into npm 7+, zero configuration overhead
- **Scope-appropriate:** For 2 apps (frontend, backend) and 1 shared package, npm workspaces is sufficient
- **BMAD-friendly:** Simpler for code generation, fewer moving parts to configure
- **No build orchestration needed:** Frontend (Vite) and backend (ts-node) have independent build processes

**Package Strategy:**
```
/ums-login (root)
├── /apps
│   ├── /frontend (React + Vite app)
│   └── /backend (Express API)
├── /packages
│   └── /shared (TypeScript types, constants)
└── package.json (workspace configuration)
```

## High Level Architecture Diagram

```mermaid
graph TB
    User[User Browser]
    Frontend[React Frontend<br/>Vite Dev Server<br/>:5173]
    Backend[Express Backend<br/>Node.js API<br/>:3000]
    Keycloak[Keycloak<br/>Identity Provider<br/>:8080]
    KeycloakDB[(PostgreSQL<br/>Keycloak Data)]

    User -->|HTTPS| Frontend
    Frontend -->|REST API<br/>JSON + Cookies| Backend
    Backend -->|Admin API<br/>User CRUD + Auth| Keycloak
    Keycloak -->|JDBC| KeycloakDB

    subgraph "Docker Compose"
        Keycloak
        KeycloakDB
    end

    subgraph "Local Development"
        Frontend
        Backend
    end

    style Frontend fill:#61dafb,stroke:#333,stroke-width:2px
    style Backend fill:#68a063,stroke:#333,stroke-width:2px
    style Keycloak fill:#4d4d4d,stroke:#f00,stroke-width:2px
```

## Architectural Patterns

The following patterns guide both frontend and backend development:

- **Monolithic Monorepo:** Single repository with multiple apps sharing common types - _Rationale:_ Simplifies dependency management, enables atomic commits, reduces coordination overhead for small-scale project while maintaining modularity

- **Keycloak Identity Management:** Keycloak provides complete user storage, authentication, and token management - _Rationale:_ Single-provider approach reduces complexity while providing all required authentication features (user registration, login, token validation, admin API)

- **Backend for Frontend (BFF):** Express backend acts as authentication service and API gateway - _Rationale:_ Centralizes authentication logic, normalizes error responses, secures API keys (Keycloak secrets never exposed to frontend)

- **Stateless Authentication with JWT:** Token-based auth without server-side sessions - _Rationale:_ Simplifies backend (no session store), scales horizontally, aligns with modern API design while meeting security requirements (httpOnly cookies prevent XSS)

- **Component-Based UI (React):** Reusable functional components with hooks - _Rationale:_ Standard React pattern enables code reusability, clear separation of concerns, excellent BMAD code generation target

- **Repository Pattern (Backend):** Abstract data access behind service layer - _Rationale:_ While we don't have a direct database, abstracting Keycloak API calls behind repositories enables testing, future provider changes, and clean architecture

- **Error Normalization Middleware:** Centralized error handling that translates Keycloak-specific errors to user-friendly messages - _Rationale:_ Ensures consistent error UX; implements FR6 requirement for specific error messages

- **Configuration as Environment Variables:** All secrets and endpoints externalized via `.env` files - _Rationale:_ Supports "out-of-box working" requirement (NFR10) - developers only configure environment, never modify code

---
