# Unified Project Structure

```plaintext
ums-login/
├── .github/                    # CI/CD workflows (future)
├── apps/                       # Application packages
│   ├── frontend/               # React frontend application
│   │   ├── public/             # Static assets
│   │   │   └── favicon.ico
│   │   ├── src/
│   │   │   ├── components/     # Reusable UI components
│   │   │   │   ├── ErrorDisplay.tsx
│   │   │   │   └── LoadingSpinner.tsx
│   │   │   ├── pages/          # Route-level components
│   │   │   │   ├── LoginPage.tsx
│   │   │   │   └── SuccessPage.tsx
│   │   │   ├── contexts/       # React Context providers
│   │   │   │   └── AuthContext.tsx
│   │   │   ├── services/       # API client layer
│   │   │   │   └── authService.ts
│   │   │   ├── hooks/          # Custom React hooks
│   │   │   │   └── useAuth.ts
│   │   │   ├── utils/          # Utility functions
│   │   │   │   └── validators.ts
│   │   │   ├── App.tsx         # Root component with routing
│   │   │   ├── main.tsx        # Vite entry point
│   │   │   └── index.css       # Tailwind CSS imports
│   │   ├── tests/              # Frontend tests
│   │   │   ├── components/
│   │   │   └── pages/
│   │   ├── index.html          # HTML template
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── vite.config.ts      # Vite configuration
│   │   ├── tailwind.config.js
│   │   └── postcss.config.js
│   │
│   └── backend/                # Express backend API
│       ├── src/
│       │   ├── routes/         # Express route handlers
│       │   │   └── auth.routes.ts
│       │   ├── services/       # Business logic layer
│       │   │   ├── AuthOrchestrator.ts
│       │   │   ├── KeycloakService.ts
│       │   │   └── ClerkService.ts
│       │   ├── middleware/     # Express middleware
│       │   │   ├── auth.middleware.ts
│       │   │   ├── error.middleware.ts
│       │   │   └── validation.middleware.ts
│       │   ├── utils/          # Utility functions
│       │   │   ├── tokenGenerator.ts
│       │   │   ├── errorNormalizer.ts
│       │   │   └── logger.ts
│       │   ├── types/          # TypeScript type definitions
│       │   │   ├── express.d.ts
│       │   │   └── errors.ts
│       │   ├── config/         # Configuration management
│       │   │   └── env.ts
│       │   ├── server.ts       # Express app setup
│       │   └── index.ts        # Entry point
│       ├── tests/              # Backend tests
│       │   ├── integration/
│       │   └── unit/
│       ├── package.json
│       ├── tsconfig.json
│       └── jest.config.js
│
├── packages/                   # Shared packages
│   └── shared/                 # Shared TypeScript types
│       ├── src/
│       │   ├── types/          # Shared interfaces
│       │   │   ├── user.ts
│       │   │   ├── auth.ts
│       │   │   └── api.ts
│       │   └── index.ts        # Package exports
│       ├── package.json
│       └── tsconfig.json
│
├── config/                     # Infrastructure config
│   └── keycloak/               # Keycloak configuration
│       └── realm-export.json   # Realm configuration template
│
├── docs/                       # Documentation
│   ├── prd.md
│   ├── brief.md
│   ├── brainstorming-session-results.md
│   └── architecture.md         # This document
│
├── .env.example                # Environment variable template
├── .gitignore
├── docker-compose.yml          # Keycloak + PostgreSQL setup
├── package.json                # Root workspace configuration
├── tsconfig.json               # Root TypeScript config
└── README.md                   # Project setup instructions
```

---
