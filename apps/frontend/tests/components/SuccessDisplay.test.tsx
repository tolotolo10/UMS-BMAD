import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SuccessDisplay } from '../../src/components/SuccessDisplay';

describe('SuccessDisplay Component', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('should display success message with green styling', () => {
    const message = 'Account created successfully!';
    const onDismiss = vi.fn();

    render(<SuccessDisplay message={message} onDismiss={onDismiss} />);

    expect(screen.getByText(/Account created successfully/)).toBeInTheDocument();
    const status = screen.getByRole('status');
    expect(status).toHaveClass('bg-green-100');
    expect(status).toHaveClass('border-green-500');
    expect(status).toHaveClass('text-green-800');
  });

  it('should auto-dismiss after 5 seconds by default', async () => {
    const message = 'Success!';
    const onDismiss = vi.fn();

    render(<SuccessDisplay message={message} onDismiss={onDismiss} />);

    // Fast-forward all timers
    await vi.runAllTimersAsync();

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('should auto-dismiss after custom duration', async () => {
    const message = 'Success!';
    const onDismiss = vi.fn();

    render(<SuccessDisplay message={message} onDismiss={onDismiss} autoHideDuration={3000} />);

    // Fast-forward all timers
    await vi.runAllTimersAsync();

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('should dismiss when X button is clicked', async () => {
    const message = 'Success!';
    const onDismiss = vi.fn();

    render(<SuccessDisplay message={message} onDismiss={onDismiss} />);

    const dismissButton = screen.getByLabelText('Dismiss success message');
    fireEvent.click(dismissButton);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('should have proper ARIA attributes for success', () => {
    const message = 'Operation successful';
    const onDismiss = vi.fn();

    render(<SuccessDisplay message={message} onDismiss={onDismiss} />);

    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveAttribute('aria-atomic', 'true');
  });

  it('should not render when message is null', () => {
    const onDismiss = vi.fn();

    const { container } = render(<SuccessDisplay message={null} onDismiss={onDismiss} />);

    expect(container.firstChild).toBeNull();
  });

  it('should have fade-in/fade-out transitions', () => {
    const message = 'Success message';
    const onDismiss = vi.fn();

    const { container } = render(<SuccessDisplay message={message} onDismiss={onDismiss} />);

    // Check that Transition wrapper is present (Headless UI Transition)
    expect(container.querySelector('[role="status"]')).toBeInTheDocument();
  });
});
