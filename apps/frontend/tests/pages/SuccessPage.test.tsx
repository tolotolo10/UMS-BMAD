import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { SuccessPage } from '../../src/pages/SuccessPage';
import { authService } from '../../src/services/authService';
import type { ApiError } from '@ums-login/shared';

// Mock react-router-dom
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock authService
vi.mock('../../src/services/authService', () => ({
  authService: {
    validateSession: vi.fn(),
  },
}));

describe('SuccessPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should display user email after successful session validation', async () => {
    const mockResponse = {
      user: {
        email: 'test@example.com',
      },
    };

    vi.mocked(authService.validateSession).mockResolvedValueOnce(mockResponse);

    render(<SuccessPage />);

    // Should show loading initially
    expect(screen.getByText('Loading...')).toBeInTheDocument();

    // Wait for email to be displayed
    await waitFor(() => {
      expect(screen.getByText('Login Successful')).toBeInTheDocument();
      expect(screen.getByText('Welcome, test@example.com')).toBeInTheDocument();
    });

    // Should call validateSession
    expect(authService.validateSession).toHaveBeenCalledTimes(1);
  });

  it('should redirect to login page on 401 unauthorized', async () => {
    const mockError: ApiError = {
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
      timestamp: new Date().toISOString(),
    };

    vi.mocked(authService.validateSession).mockRejectedValueOnce(mockError);

    render(<SuccessPage />);

    // Should show loading initially
    expect(screen.getByText('Loading...')).toBeInTheDocument();

    // Wait for redirect to be called
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });
  });

  it('should show loading state during session validation', async () => {
    let resolvePromise: (value: { user: { email: string } }) => void;
    const mockPromise = new Promise<{ user: { email: string } }>((resolve) => {
      resolvePromise = resolve;
    });

    vi.mocked(authService.validateSession).mockReturnValueOnce(mockPromise);

    render(<SuccessPage />);

    // Should show loading state
    expect(screen.getByText('Loading...')).toBeInTheDocument();

    // Resolve the promise
    resolvePromise!({ user: { email: 'test@example.com' } });

    // Wait for content to be displayed
    await waitFor(() => {
      expect(screen.getByText('Login Successful')).toBeInTheDocument();
    });
  });

  it('should display error message for non-401 errors', async () => {
    const mockError: ApiError = {
      code: 'NETWORK_ERROR',
      message: 'Network request failed',
      timestamp: new Date().toISOString(),
    };

    vi.mocked(authService.validateSession).mockRejectedValueOnce(mockError);

    render(<SuccessPage />);

    // Wait for error to be displayed
    await waitFor(() => {
      expect(screen.getByText('Error: Network request failed')).toBeInTheDocument();
    });

    // Should not redirect on non-401 errors
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('should call validateSession on component mount', async () => {
    const mockResponse = {
      user: {
        email: 'test@example.com',
      },
    };

    vi.mocked(authService.validateSession).mockResolvedValueOnce(mockResponse);

    render(<SuccessPage />);

    // Verify validateSession was called immediately
    expect(authService.validateSession).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(screen.getByText('Login Successful')).toBeInTheDocument();
    });
  });

  it('should display centered layout with green heading', async () => {
    const mockResponse = {
      user: {
        email: 'test@example.com',
      },
    };

    vi.mocked(authService.validateSession).mockResolvedValueOnce(mockResponse);

    render(<SuccessPage />);

    await waitFor(() => {
      const heading = screen.getByText('Login Successful');
      expect(heading).toBeInTheDocument();
      expect(heading.tagName).toBe('H1');
      expect(heading.className).toContain('text-green-600');
    });
  });
});
