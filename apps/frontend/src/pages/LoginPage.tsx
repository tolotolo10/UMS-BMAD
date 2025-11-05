import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ApiError } from '@ums-login/shared';
import { useAuth } from '../hooks/useAuth';
import { ErrorDisplay } from '../components/ErrorDisplay';
import { SuccessDisplay } from '../components/SuccessDisplay';

export const LoginPage: React.FC = () => {
  // Component state
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form ref for validation
  const formRef = useRef<HTMLFormElement>(null);

  // Auth context and navigation
  const { register: registerUser, login: loginUser } = useAuth();
  const navigate = useNavigate();

  // Placeholder event handlers
  const handleRegister = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();

    // Clear previous error and success messages
    setError(null);
    setSuccessMessage(null);

    // Trigger HTML5 validation
    if (!formRef.current?.checkValidity()) {
      formRef.current?.reportValidity();
      return;
    }

    // Client-side validation for password length
    if (password.length < 8) {
      setError({
        code: 'INVALID_PASSWORD',
        message: 'Password must be at least 8 characters',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    setLoading(true);
    try {
      await registerUser(email, password);
      // Success handling
      setSuccessMessage('Account created successfully! You can now log in.');
      setPassword(''); // Clear password field for security
    } catch (err) {
      // Error handling with safe type checking
      const apiError = err as ApiError;

      // Console error logging for debugging (never log passwords)
      console.error('[Registration Error]', {
        code: apiError?.code,
        message: apiError?.message,
        timestamp: apiError?.timestamp,
      });

      // Map error codes to user-friendly messages with optional chaining safety
      if (apiError?.code === 'USER_EXISTS') {
        setError({
          ...apiError,
          message: 'User already exists',
        });
      } else if (apiError?.code === 'INVALID_EMAIL') {
        setError({
          ...apiError,
          message: 'Invalid email format',
        });
      } else if (apiError?.code === 'INVALID_PASSWORD') {
        setError({
          ...apiError,
          message: 'Password must be at least 8 characters',
        });
      } else if (apiError?.code === 'NETWORK_ERROR') {
        setError({
          ...apiError,
          message: 'Network error - please try again',
        });
      } else {
        setError(apiError);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();

    // Clear previous error and success messages
    setError(null);
    setSuccessMessage(null);

    // Trigger HTML5 validation
    if (!formRef.current?.checkValidity()) {
      formRef.current?.reportValidity();
      return;
    }

    // Client-side validation for password length
    if (password.length < 8) {
      setError({
        code: 'INVALID_PASSWORD',
        message: 'Password must be at least 8 characters',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    setLoading(true);
    try {
      // Call login through AuthContext - this updates isAuthenticated state
      await loginUser(email, password);

      // Navigate to success page within 200ms (React state update + navigation)
      navigate('/success');
    } catch (err) {
      // Error handling with safe type checking
      const apiError = err as ApiError;

      // Console error logging for debugging (never log passwords)
      console.error('[Login Error]', {
        code: apiError?.code,
        message: apiError?.message,
        timestamp: apiError?.timestamp,
      });

      // Map error codes to user-friendly messages
      if (apiError?.code === 'INVALID_CREDENTIALS') {
        setError({
          ...apiError,
          message: 'Invalid credentials',
        });
      } else if (apiError?.code === 'USER_NOT_FOUND') {
        setError({
          ...apiError,
          message: 'User not found',
        });
      } else if (apiError?.code === 'NETWORK_ERROR') {
        setError({
          ...apiError,
          message: 'Network error - please try again',
        });
      } else {
        setError(apiError);
      }

      // Clear password field after failed login for security
      setPassword('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow">
        <h1 className="text-3xl font-bold text-center">UMS Login</h1>

        {/* Error Display */}
        <ErrorDisplay
          error={error}
          onDismiss={() => setError(null)}
        />

        {/* Success Display */}
        <SuccessDisplay
          message={successMessage}
          onDismiss={() => setSuccessMessage(null)}
          autoHideDuration={3000}
        />

        <form ref={formRef} className="space-y-6">
          {/* Email Input */}
          <div>
            <label htmlFor="email" className="sr-only">
              Email
            </label>
            <input
              id="email"
              type="email"
              placeholder="Email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Email address"
            />
          </div>

          {/* Password Input */}
          <div>
            <label htmlFor="password" className="sr-only">
              Password
            </label>
            <input
              id="password"
              type="password"
              placeholder="Password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Password (minimum 8 characters)"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-4">
            <button
              type="button"
              onClick={handleRegister}
              disabled={loading}
              className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label="Create a new account"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
            <button
              type="button"
              onClick={handleLogin}
              disabled={loading}
              className="flex-1 py-2 px-4 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label="Log in to your account"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
