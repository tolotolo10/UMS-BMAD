# Coding Standards

## Critical Fullstack Rules

- **Type Sharing:** Always define types in `packages/shared` and import from there. Never duplicate type definitions between frontend and backend. Use `import type { User } from '@ums-login/shared'`.

- **API Calls:** Never make direct HTTP calls from components. Always use the service layer (`authService`). Components should call `authService.login()`, not `fetch('/api/auth/login')`.

- **Environment Variables:** Access only through config objects, never `process.env` directly (except in config initialization). Create `config/env.ts` that exports validated environment variables.

- **Error Handling:** All API routes must use the ErrorHandler middleware. Never send raw errors to frontend. All errors must conform to `ErrorResponse` format with normalized `ApiError` codes.

- **State Updates:** Never mutate state directly. Use React's setState or reducer patterns. Avoid direct property assignment (`state.user = ...`). Always use functional updates: `setState(prev => ({ ...prev, user }))`.

- **Async/Await:** Always use async/await, never raw Promises with `.then()`. Wrap async operations in try-catch. Example: `try { await login() } catch (err) { handleError(err) }`.

- **Cookie Security:** Never access auth tokens from JavaScript (they're in httpOnly cookies). Frontend should never manipulate `document.cookie` for auth_token.

- **Password Handling:** Never log passwords, store passwords in state longer than necessary, or include passwords in error messages. Clear password fields after submission.

- **Import Paths:** Use absolute imports with TypeScript path aliases. Configure in `tsconfig.json`: `"@/*": ["./src/*"]`. Prefer `import { X } from '@/components/X'` over relative paths.

- **Null Checks:** Always check for null/undefined before accessing nested properties. Use optional chaining: `user?.email` instead of `user && user.email`.

## Naming Conventions

| Element | Frontend | Backend | Example |
|---------|----------|---------|---------|
| Components | PascalCase | - | `UserProfile.tsx`, `ErrorDisplay.tsx` |
| Hooks | camelCase with 'use' | - | `useAuth.ts`, `useForm.ts` |
| Services | PascalCase (class) | PascalCase (class) | `AuthService`, `KeycloakService` |
| API Routes | - | kebab-case | `/api/auth/register`, `/api/user-profile` |
| Database Tables | - | snake_case (Keycloak) | `user_entity`, `credential` |
| Variables | camelCase | camelCase | `userId`, `emailAddress`, `isAuthenticated` |
| Constants | UPPER_SNAKE_CASE | UPPER_SNAKE_CASE | `API_BASE_URL`, `JWT_SECRET`, `MAX_RETRIES` |
| Types/Interfaces | PascalCase | PascalCase | `User`, `AuthResponse`, `ApiError` |

---
