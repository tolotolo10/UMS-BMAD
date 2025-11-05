import type { RegisterRequest, LoginRequest, AuthResponse, ErrorResponse } from '@ums-login/shared';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

class AuthService {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        credentials: 'include', // CRITICAL: Include cookies for httpOnly auth_token
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      // Check if response is JSON before parsing
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw {
          code: 'INVALID_RESPONSE',
          message: 'Server returned non-JSON response',
          timestamp: new Date().toISOString(),
        };
      }

      const data = await response.json();

      if (!data.success) {
        throw (data as ErrorResponse).error; // Throw ApiError for error handling
      }

      return data as T;
    } catch (error) {
      // Handle network errors and parsing errors
      if (error instanceof TypeError) {
        throw {
          code: 'NETWORK_ERROR',
          message: 'Network request failed. Please check your connection.',
          timestamp: new Date().toISOString(),
        };
      }
      // Re-throw ApiError objects as-is
      throw error;
    }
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
