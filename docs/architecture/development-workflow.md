# Development Workflow

## Local Development Setup

### Prerequisites

```bash
# Required software
node --version  # v18.0.0 or higher
npm --version   # v9.0.0 or higher (npm 7+ for workspaces)
docker --version # v20.0.0 or higher
docker-compose --version # v2.0.0 or higher

# Optional but recommended
git --version   # Version control
```

### Initial Setup

```bash
# 1. Clone repository (or use BMAD-generated code)
git clone <repository-url> ums-login
cd ums-login

# 2. Install all dependencies (root + all workspaces)
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your Keycloak and Clerk credentials

# 4. Start Keycloak container
docker-compose up -d

# 5. Wait for Keycloak to be ready (30-60 seconds)
# Check health: curl http://localhost:8080

# 6. Configure Keycloak realm (one-time setup)
# - Open http://localhost:8080 in browser
# - Login with admin/admin (from docker-compose.yml)
# - Create realm "ums-login"
# - Create client with Client Credentials
# - Copy client ID/secret to .env

# 7. Configure Clerk
# - Sign up at https://dashboard.clerk.com
# - Create application
# - Copy Publishable Key and Secret Key to .env

# 8. Start development servers
npm run dev
```

### Development Commands

```bash
# Start all services (frontend + backend)
npm run dev

# Start frontend only
npm run dev:frontend
# Runs on http://localhost:5173

# Start backend only
npm run dev:backend
# Runs on http://localhost:3000

# Run tests
npm test                 # All tests (frontend + backend)
npm run test:frontend    # Frontend tests only (Vitest)
npm run test:backend     # Backend tests only (Jest)
npm run test:watch       # Watch mode for development

# Linting and formatting
npm run lint             # ESLint check
npm run lint:fix         # Auto-fix linting issues
npm run format           # Prettier format

# Type checking
npm run typecheck        # TypeScript compilation check (no emit)

# Build for production
npm run build            # Build both frontend and backend
npm run build:frontend   # Frontend production build (dist/)
npm run build:backend    # Backend compilation (dist/)
```

## Environment Configuration

### Required Environment Variables

**Frontend (.env.local):**
```bash
# API Backend URL
VITE_API_URL=http://localhost:3000
```

**Backend (.env):**
```bash
# Server Configuration
NODE_ENV=development
PORT=3000

# Keycloak Configuration
KEYCLOAK_URL=http://localhost:8080
KEYCLOAK_REALM=ums-login
KEYCLOAK_CLIENT_ID=ums-backend
KEYCLOAK_CLIENT_SECRET=your-client-secret-here

# Clerk Configuration
CLERK_PUBLISHABLE_KEY=pk_test_xxxxxxxxxxxxx
CLERK_SECRET_KEY=sk_test_xxxxxxxxxxxxx

# JWT Configuration
JWT_SECRET=your-jwt-secret-change-in-production

# CORS Configuration
CORS_ORIGIN=http://localhost:5173
```

**Docker Compose (.env at root):**
```bash
# Keycloak Admin Credentials
KEYCLOAK_ADMIN=admin
KEYCLOAK_ADMIN_PASSWORD=admin

# PostgreSQL (for Keycloak)
POSTGRES_DB=keycloak
POSTGRES_USER=keycloak
POSTGRES_PASSWORD=keycloak_db_password
```

---
