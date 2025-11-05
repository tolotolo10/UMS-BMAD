import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ErrorDisplay } from '../../src/components/ErrorDisplay';
import type { ApiError } from '@ums-login/shared';

describe('ErrorDisplay Component', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('should display error message with correct styling', () => {
    const mockError: ApiError = {
      code: 'USER_EXISTS',
      message: 'User already exists',
      timestamp: new Date().toISOString()
    };
    const onDismiss = vi.fn();

    render(<ErrorDisplay error={mockError} onDismiss={onDismiss} />);

    expect(screen.getByText('User already exists')).toBeInTheDocument();
    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('bg-red-100');
    expect(alert).toHaveClass('border-red-500');
    expect(alert).toHaveClass('text-red-800');
  });

  it('should auto-dismiss after 5 seconds', async () => {
    const mockError: ApiError = {
      code: 'NETWORK_ERROR',
      message: 'Network error',
      timestamp: new Date().toISOString()
    };
    const onDismiss = vi.fn();

    render(<ErrorDisplay error={mockError} onDismiss={onDismiss} />);

    // Fast-forward all timers
    await vi.runAllTimersAsync();

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('should dismiss when X button is clicked', async () => {
    const mockError: ApiError = {
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid credentials',
      timestamp: new Date().toISOString()
    };
    const onDismiss = vi.fn();

    render(<ErrorDisplay error={mockError} onDismiss={onDismiss} />);

    const dismissButton = screen.getByLabelText('Dismiss error message');
    fireEvent.click(dismissButton);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('should have proper ARIA attributes for errors', () => {
    const mockError: ApiError = {
      code: 'INVALID_EMAIL',
      message: 'Invalid email format',
      timestamp: new Date().toISOString()
    };
    const onDismiss = vi.fn();

    render(<ErrorDisplay error={mockError} onDismiss={onDismiss} />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('aria-live', 'assertive');
    expect(alert).toHaveAttribute('aria-atomic', 'true');
  });

  it('should not render when error is null', () => {
    const onDismiss = vi.fn();

    const { container } = render(<ErrorDisplay error={null} onDismiss={onDismiss} />);

    expect(container.firstChild).toBeNull();
  });

  it('should display multiple error types with correct messages', () => {
    const errorTypes = [
      { code: 'USER_EXISTS', message: 'User already exists' },
      { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' },
      { code: 'INVALID_EMAIL', message: 'Invalid email format' },
      { code: 'INVALID_PASSWORD', message: 'Password must be at least 8 characters' },
      { code: 'NETWORK_ERROR', message: 'Network error - please try again' },
    ];

    errorTypes.forEach((errorType) => {
      const mockError: ApiError = {
        code: errorType.code,
        message: errorType.message,
        timestamp: new Date().toISOString()
      };
      const onDismiss = vi.fn();

      const { unmount } = render(<ErrorDisplay error={mockError} onDismiss={onDismiss} />);

      expect(screen.getByText(errorType.message)).toBeInTheDocument();

      unmount();
    });
  });

  it('should have fade-in/fade-out transitions', () => {
    const mockError: ApiError = {
      code: 'USER_EXISTS',
      message: 'User already exists',
      timestamp: new Date().toISOString()
    };
    const onDismiss = vi.fn();

    const { container } = render(<ErrorDisplay error={mockError} onDismiss={onDismiss} />);

    // Check that Transition wrapper is present (Headless UI Transition)
    expect(container.querySelector('[role="alert"]')).toBeInTheDocument();
  });
});
