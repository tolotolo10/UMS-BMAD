# Backend Architecture

## Service Architecture

### Function Organization

```
apps/backend/src/
├── routes/               # Express route handlers
│   └── auth.routes.ts    # Authentication routes
├── services/             # Business logic layer
│   ├── AuthOrchestrator.ts   # Dual-provider orchestration
│   ├── KeycloakService.ts    # Keycloak API client
│   └── ClerkService.ts       # Clerk SDK wrapper
├── middleware/           # Express middleware
│   ├── auth.middleware.ts    # Token validation
│   ├── error.middleware.ts   # Error normalization
│   └── validation.middleware.ts # Input validation
├── utils/                # Utility functions
│   ├── tokenGenerator.ts     # JWT signing/verification
│   ├── errorNormalizer.ts    # Provider error mapping
│   └── logger.ts             # Pino logger setup
├── types/                # Backend-specific types
│   └── express.d.ts      # Express type extensions
├── config/               # Configuration
│   └── env.ts            # Environment validation
├── server.ts             # Express app setup
└── index.ts              # Entry point
```

### Controller Template (Express Router)

```typescript
// routes/auth.routes.ts
import { Router } from 'express';
import { body } from 'express-validator';
import { AuthOrchestrator } from '../services/AuthOrchestrator';
import { validateToken } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';

const router = Router();
const authOrchestrator = new AuthOrchestrator();

router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }),
    validate,
  ],
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const result = await authOrchestrator.registerUser(email, password);

      res.cookie('auth_token', result.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
      });

      res.status(201).json({
        success: true,
        message: 'Account created successfully',
        user: { id: result.user.id, email: result.user.email },
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').exists(),
    validate,
  ],
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const result = await authOrchestrator.loginUser(email, password);

      res.cookie('auth_token', result.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 24 * 60 * 60 * 1000,
      });

      res.status(200).json({
        success: true,
        message: 'Login successful',
        user: { id: result.user.id, email: result.user.email },
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get('/success', validateToken, async (req, res) => {
  res.json({
    success: true,
    user: { email: req.user!.email },
  });
});

export default router;
```

## Authentication and Authorization

### Auth Middleware

```typescript
// middleware/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { AuthToken } from '@ums-login/shared';

const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-change-in-production';

export const validateToken = (req: Request, res: Response, next: NextFunction) => {
  const token = req.cookies.auth_token;

  if (!token) {
    return next(new UnauthorizedError('Authentication required'));
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthToken;

    // Check expiration
    if (new Date(decoded.expiresAt) < new Date()) {
      return next(new UnauthorizedError('Token expired'));
    }

    // Attach user to request
    req.user = {
      id: decoded.userId,
      email: decoded.email,
    };

    next();
  } catch (error) {
    next(new UnauthorizedError('Invalid token'));
  }
};

// Type extension for Express Request
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
      };
    }
  }
}
```

---
