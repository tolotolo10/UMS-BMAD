# Frontend Architecture

## Component Architecture

### Component Organization

```
apps/frontend/src/
├── components/           # Reusable UI components
│   ├── ErrorDisplay.tsx  # Error notification component
│   └── LoadingSpinner.tsx # Loading state indicator
├── pages/                # Route-level page components
│   ├── LoginPage.tsx     # Main login/registration page
│   └── SuccessPage.tsx   # Protected success page
├── contexts/             # React Context providers
│   └── AuthContext.tsx   # Global auth state management
├── services/             # API client services
│   └── authService.ts    # Backend API calls
├── hooks/                # Custom React hooks
│   └── useAuth.ts        # Auth context consumer hook
├── types/                # Frontend-specific types
│   └── index.ts          # Re-export shared types
├── utils/                # Utility functions
│   └── validators.ts     # Client-side validation
├── App.tsx               # Root component with routing
├── main.tsx              # Vite entry point
└── index.css             # Tailwind directives
```

### Component Template

```typescript
// Example: LoginPage.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ErrorDisplay } from '../components/ErrorDisplay';
import type { ApiError } from '@ums-login/shared';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(false);
  const { register, login } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await register(email, password);
      // Success message shown, enable login
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await login(email, password);
      navigate('/success');
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow">
        <h1 className="text-3xl font-bold text-center">UMS Login</h1>

        {error && <ErrorDisplay error={error} onDismiss={() => setError(null)} />}

        <form className="space-y-6">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            minLength={8}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
          />

          <div className="flex space-x-4">
            <button
              onClick={handleRegister}
              disabled={loading}
              className="flex-1 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              Create Account
            </button>
            <button
              onClick={handleLogin}
              disabled={loading}
              className="flex-1 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
            >
              Login
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
```

## State Management Architecture

### State Structure

```typescript
// contexts/AuthContext.tsx
interface AuthState {
  isAuthenticated: boolean;
  user: { id: string; email: string } | null;
  loading: boolean;
}

interface AuthContextValue extends AuthState {
  register: (email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  validateSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    isAuthenticated: false,
    user: null,
    loading: true,
  });

  const register = async (email: string, password: string) => {
    const response = await authService.register(email, password);
    // Note: Don't set authenticated on register, only show success message
  };

  const login = async (email: string, password: string) => {
    const response = await authService.login(email, password);
    setState({ isAuthenticated: true, user: response.user, loading: false });
  };

  const logout = () => {
    setState({ isAuthenticated: false, user: null, loading: false });
    // Future: Call backend logout endpoint
  };

  const validateSession = async () => {
    try {
      const response = await authService.validateSession();
      setState({ isAuthenticated: true, user: response.user, loading: false });
    } catch {
      setState({ isAuthenticated: false, user: null, loading: false });
    }
  };

  useEffect(() => {
    validateSession();
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, register, login, logout, validateSession }}>
      {children}
    </AuthContext.Provider>
  );
};
```

### State Management Patterns

- **Single Source of Truth:** AuthContext is the only source for authentication state
- **Optimistic Updates:** Don't update state until API confirms success (no optimistic UI)
- **Loading States:** Track loading for each async operation (register, login, validate)
- **Error Handling:** Errors thrown from service layer, caught by components
- **Session Persistence:** Validated on mount via validateSession()

## Routing Architecture

### Route Organization

```typescript
// App.tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { SuccessPage } from './pages/SuccessPage';
import { ProtectedRoute } from './components/ProtectedRoute';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route
            path="/success"
            element={
              <ProtectedRoute>
                <SuccessPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};
```

### Protected Route Pattern

```typescript
// components/ProtectedRoute.tsx
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};
```

## Frontend Services Layer

### API Client Setup

```typescript
// services/authService.ts
import type { RegisterRequest, LoginRequest, AuthResponse, ErrorResponse } from '@ums-login/shared';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

class AuthService {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      credentials: 'include', // Include cookies
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!data.success) {
      throw (data as ErrorResponse).error;
    }

    return data as T;
  }

  async register(email: string, password: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password } as RegisterRequest),
    });
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password } as LoginRequest),
    });
  }

  async validateSession(): Promise<{ user: { email: string } }> {
    return this.request<{ user: { email: string } }>('/api/auth/success');
  }
}

export const authService = new AuthService();
```

---
