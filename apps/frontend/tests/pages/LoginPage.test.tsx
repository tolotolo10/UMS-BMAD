import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage } from '../../src/pages/LoginPage';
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

// Mock AuthContext
const mockLogin = vi.fn();
const mockRegister = vi.fn();
vi.mock('../../src/hooks/useAuth', () => ({
  useAuth: () => ({
    login: mockLogin,
    register: mockRegister,
    isAuthenticated: false,
    user: null,
    loading: false,
    logout: vi.fn(),
    validateSession: vi.fn(),
  }),
}));

// Mock authService
vi.mock('../../src/services/authService', () => ({
  authService: {
    register: vi.fn(),
    login: vi.fn(),
  },
}));

describe('LoginPage - Account Creation Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset success message state between tests
    mockRegister.mockResolvedValue(undefined);
  });

  it('should display success message on successful registration', async () => {
    const user = userEvent.setup();

    mockRegister.mockResolvedValueOnce(undefined);

    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText('Email');
    const passwordInput = screen.getByPlaceholderText('Password');
    const createAccountButton = screen.getByText('Create Account');

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'password123');
    await user.click(createAccountButton);

    await waitFor(() => {
      expect(screen.getByText('Account created successfully! You can now log in.')).toBeInTheDocument();
    });
  });

  it('should display "User already exists" error on 409 response', async () => {
    const user = userEvent.setup();
    const mockError: ApiError = {
      code: 'USER_EXISTS',
      message: 'User with this email already exists',
      timestamp: new Date().toISOString(),
    };

    mockRegister.mockRejectedValueOnce(mockError);

    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText('Email');
    const passwordInput = screen.getByPlaceholderText('Password');
    const createAccountButton = screen.getByText('Create Account');

    await user.type(emailInput, 'existing@example.com');
    await user.type(passwordInput, 'password123');
    await user.click(createAccountButton);

    await waitFor(() => {
      expect(screen.getByText('User already exists')).toBeInTheDocument();
    });
  });

  it('should display invalid email error on 400 INVALID_EMAIL response', async () => {
    const user = userEvent.setup();
    const mockError: ApiError = {
      code: 'INVALID_EMAIL',
      message: 'Invalid email format',
      timestamp: new Date().toISOString(),
    };

    mockRegister.mockRejectedValueOnce(mockError);

    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText('Email');
    const passwordInput = screen.getByPlaceholderText('Password');
    const createAccountButton = screen.getByText('Create Account');

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'password123');
    await user.click(createAccountButton);

    await waitFor(() => {
      expect(screen.getByText('Invalid email format')).toBeInTheDocument();
    });
  });

  it('should not call API with password too short', async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText('Email');
    const passwordInput = screen.getByPlaceholderText('Password') as HTMLInputElement;

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'short');

    // HTML5 validation should prevent submission
    expect(passwordInput.value).toBe('short');
    expect(passwordInput.validity.valid).toBe(false);

    // Ensure API is not called
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('should display network error on 500 response', async () => {
    const user = userEvent.setup();
    const mockError: ApiError = {
      code: 'NETWORK_ERROR',
      message: 'Network request failed',
      timestamp: new Date().toISOString(),
    };

    mockRegister.mockRejectedValueOnce(mockError);

    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText('Email');
    const passwordInput = screen.getByPlaceholderText('Password');
    const createAccountButton = screen.getByText('Create Account');

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'password123');
    await user.click(createAccountButton);

    await waitFor(() => {
      expect(screen.getByText('Network error - please try again')).toBeInTheDocument();
    });
  });

  it('should show loading state during API call', async () => {
    const user = userEvent.setup();
    let resolvePromise: () => void;
    const mockPromise = new Promise<void>((resolve) => {
      resolvePromise = resolve;
    });

    mockRegister.mockReturnValueOnce(mockPromise);

    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText('Email');
    const passwordInput = screen.getByPlaceholderText('Password');
    const createAccountButton = screen.getByText('Create Account');

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'password123');
    await user.click(createAccountButton);

    // Check loading text appears
    await waitFor(() => {
      expect(screen.getByText('Creating account...')).toBeInTheDocument();
    });

    // Check button is disabled
    expect(createAccountButton).toBeDisabled();

    // Resolve the promise
    resolvePromise!();

    await waitFor(() => {
      expect(screen.getByText('Create Account')).toBeInTheDocument();
    });
  });

  it('should allow user to dismiss error message', async () => {
    const user = userEvent.setup();
    const mockError: ApiError = {
      code: 'USER_EXISTS',
      message: 'User with this email already exists',
      timestamp: new Date().toISOString(),
    };

    mockRegister.mockRejectedValueOnce(mockError);

    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText('Email');
    const passwordInput = screen.getByPlaceholderText('Password');
    const createAccountButton = screen.getByText('Create Account');

    await user.type(emailInput, 'existing@example.com');
    await user.type(passwordInput, 'password123');
    await user.click(createAccountButton);

    await waitFor(() => {
      expect(screen.getByText('User already exists')).toBeInTheDocument();
    });

    // Find and click dismiss button
    const dismissButton = screen.getByLabelText('Dismiss error message');
    await user.click(dismissButton);

    await waitFor(() => {
      expect(screen.queryByText('User already exists')).not.toBeInTheDocument();
    });
  });

  it('should clear password field after successful registration', async () => {
    const user = userEvent.setup();

    mockRegister.mockResolvedValueOnce(undefined);

    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText('Email') as HTMLInputElement;
    const passwordInput = screen.getByPlaceholderText('Password') as HTMLInputElement;
    const createAccountButton = screen.getByText('Create Account');

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'password123');
    await user.click(createAccountButton);

    await waitFor(() => {
      expect(screen.getByText('Account created successfully! You can now log in.')).toBeInTheDocument();
    });

    // Check password field is cleared
    expect(passwordInput.value).toBe('');
  });
});

describe('LoginPage - Login Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should navigate to /success on successful login', async () => {
    const user = userEvent.setup();

    mockLogin.mockResolvedValueOnce(undefined);

    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText('Email');
    const passwordInput = screen.getByPlaceholderText('Password');
    const loginButton = screen.getByText('Login');

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'password123');
    await user.click(loginButton);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'password123');
      expect(mockNavigate).toHaveBeenCalledWith('/success');
    });
  });

  it('should display "Invalid credentials" error on INVALID_CREDENTIALS', async () => {
    const user = userEvent.setup();
    const mockError: ApiError = {
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid email or password',
      timestamp: new Date().toISOString(),
    };

    mockLogin.mockRejectedValueOnce(mockError);

    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText('Email');
    const passwordInput = screen.getByPlaceholderText('Password');
    const loginButton = screen.getByText('Login');

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'wrongpassword');
    await user.click(loginButton);

    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
    });
  });

  it('should display "User not found" error on USER_NOT_FOUND', async () => {
    const user = userEvent.setup();
    const mockError: ApiError = {
      code: 'USER_NOT_FOUND',
      message: 'User not found',
      timestamp: new Date().toISOString(),
    };

    mockLogin.mockRejectedValueOnce(mockError);

    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText('Email');
    const passwordInput = screen.getByPlaceholderText('Password');
    const loginButton = screen.getByText('Login');

    await user.type(emailInput, 'nonexistent@example.com');
    await user.type(passwordInput, 'password123');
    await user.click(loginButton);

    await waitFor(() => {
      expect(screen.getByText('User not found')).toBeInTheDocument();
    });
  });

  it('should display network error message on NETWORK_ERROR', async () => {
    const user = userEvent.setup();
    const mockError: ApiError = {
      code: 'NETWORK_ERROR',
      message: 'Network request failed',
      timestamp: new Date().toISOString(),
    };

    mockLogin.mockRejectedValueOnce(mockError);

    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText('Email');
    const passwordInput = screen.getByPlaceholderText('Password');
    const loginButton = screen.getByText('Login');

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'password123');
    await user.click(loginButton);

    await waitFor(() => {
      expect(screen.getByText('Network error - please try again')).toBeInTheDocument();
    });
  });

  it('should show loading state during login API call', async () => {
    const user = userEvent.setup();
    let resolvePromise: () => void;
    const mockPromise = new Promise<void>((resolve) => {
      resolvePromise = resolve;
    });

    mockLogin.mockReturnValueOnce(mockPromise);

    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText('Email');
    const passwordInput = screen.getByPlaceholderText('Password');
    const loginButton = screen.getByText('Login');

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'password123');
    await user.click(loginButton);

    // Check button is disabled during loading
    await waitFor(() => {
      expect(loginButton).toBeDisabled();
    });

    // Resolve the promise
    resolvePromise!();

    await waitFor(() => {
      expect(loginButton).not.toBeDisabled();
    });
  });

  it('should clear password field after failed login', async () => {
    const user = userEvent.setup();
    const mockError: ApiError = {
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid credentials',
      timestamp: new Date().toISOString(),
    };

    mockLogin.mockRejectedValueOnce(mockError);

    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText('Email') as HTMLInputElement;
    const passwordInput = screen.getByPlaceholderText('Password') as HTMLInputElement;
    const loginButton = screen.getByText('Login');

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'wrongpassword');
    await user.click(loginButton);

    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
    });

    // Check password field is cleared for security
    expect(passwordInput.value).toBe('');
  });

});
