import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import type { ApiError } from '@ums-login/shared';

export const SuccessPage: React.FC = () => {
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const validateSession = async () => {
      try {
        const response = await authService.validateSession();
        setEmail(response.user.email);
      } catch (err) {
        const apiError = err as ApiError;
        if (apiError?.code === 'UNAUTHORIZED') {
          // Redirect to login page on unauthorized
          navigate('/');
        } else {
          setError(apiError);
        }
      } finally {
        setLoading(false);
      }
    };

    validateSession();
  }, [navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-gray-700">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow text-center">
          <div className="text-red-600">Error: {error.message}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow text-center">
        <h1 className="text-3xl font-bold text-green-600">Login Successful</h1>
        <p className="text-lg text-gray-700">Welcome, {email}</p>
      </div>
    </div>
  );
};
