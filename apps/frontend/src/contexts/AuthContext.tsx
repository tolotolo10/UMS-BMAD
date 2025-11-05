import React, { createContext, useState, useCallback, type ReactNode } from 'react';
import { authService } from '../services/authService';
import type { AuthResponse } from '@ums-login/shared';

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

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    isAuthenticated: false,
    user: null,
    loading: false,
  });

  const register = useCallback(async (email: string, password: string) => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      await authService.register(email, password);
      // Registration does NOT set isAuthenticated (user must login after creating account)
      setState({
        isAuthenticated: false,
        user: null,
        loading: false,
      });
    } catch (error) {
      // Ensure loading is reset on error
      setState((prev) => ({ ...prev, loading: false }));
      throw error; // Re-throw to allow caller to handle
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const response: AuthResponse = await authService.login(email, password);
      // Login DOES set isAuthenticated and stores user details
      setState({
        isAuthenticated: true,
        user: response.user,
        loading: false,
      });
    } catch (error) {
      // Ensure loading is reset on error
      setState((prev) => ({ ...prev, loading: false }));
      throw error; // Re-throw to allow caller to handle
    }
  }, []);

  const logout = useCallback(() => {
    setState({
      isAuthenticated: false,
      user: null,
      loading: false,
    });
  }, []);

  const validateSession = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const response = await authService.validateSession();
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        // Note: Session validation endpoint doesn't return user ID, using empty string
        user: { id: prev.user?.id || '', email: response.user.email },
        loading: false,
      }));
    } catch (error) {
      // Ensure loading is reset on error
      setState((prev) => ({ ...prev, loading: false }));
      throw error; // Re-throw to allow caller to handle
    }
  }, []);

  const value: AuthContextValue = {
    ...state,
    register,
    login,
    logout,
    validateSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export { AuthContext };
