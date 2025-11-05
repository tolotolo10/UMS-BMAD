# Testing Strategy

## Testing Pyramid

```
        E2E Tests (Manual)
       /                \
  Integration Tests (Jest)
 /                          \
Frontend Unit (Vitest)  Backend Unit (Jest)
```

## Test Organization

**Frontend Tests:**
```
apps/frontend/tests/
├── components/
│   ├── ErrorDisplay.test.tsx
│   └── LoadingSpinner.test.tsx
├── pages/
│   ├── LoginPage.test.tsx
│   └── SuccessPage.test.tsx
├── services/
│   └── authService.test.ts
└── hooks/
    └── useAuth.test.ts
```

**Backend Tests:**
```
apps/backend/tests/
├── unit/
│   ├── services/
│   │   ├── AuthOrchestrator.test.ts
│   │   ├── KeycloakService.test.ts
│   │   └── ClerkService.test.ts
│   └── utils/
│       ├── tokenGenerator.test.ts
│       └── errorNormalizer.test.ts
└── integration/
    └── auth.routes.test.ts
```

**E2E Tests:**
Manual testing checklist (no automated E2E per PRD):
1. Start services → Create account → Verify success
2. Attempt duplicate → Verify "User already exists" error
3. Login with created account → Verify success page shows email
4. Test invalid credentials → Verify error message
5. Test validation errors (invalid email, short password)
6. Test network error (stop backend, attempt login)

---
