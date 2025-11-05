import React, { useEffect } from 'react';
import { Transition } from '@headlessui/react';
import type { ApiError } from '@ums-login/shared';

interface ErrorDisplayProps {
  error: ApiError | null;
  onDismiss: () => void;
  variant?: 'error' | 'success';
  message?: string;
}

export const ErrorDisplay: React.FC<ErrorDisplayProps> = ({
  error,
  onDismiss,
  variant = 'error',
  message
}) => {
  const displayMessage = message || error?.message;
  const isVisible = !!(error || message);

  // Auto-dismiss after 5 seconds
  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        onDismiss();
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [isVisible, onDismiss]);

  const colors = {
    error: {
      bg: 'bg-red-100',
      text: 'text-red-800',
      border: 'border-red-500',
      button: 'text-red-600 hover:text-red-800',
    },
    success: {
      bg: 'bg-green-100',
      text: 'text-green-800',
      border: 'border-green-500',
      button: 'text-green-600 hover:text-green-800',
    },
  };

  const colorScheme = colors[variant];

  return (
    <Transition
      show={isVisible}
      enter="transition-opacity duration-200"
      enterFrom="opacity-0"
      enterTo="opacity-100"
      leave="transition-opacity duration-200"
      leaveFrom="opacity-100"
      leaveTo="opacity-0"
    >
      <div
        className={`flex items-center justify-between p-4 mb-4 rounded-md border ${colorScheme.bg} ${colorScheme.text} ${colorScheme.border}`}
        role={variant === 'error' ? 'alert' : 'status'}
        aria-live={variant === 'error' ? 'assertive' : 'polite'}
        aria-atomic="true"
      >
        <p className="flex-1">{displayMessage}</p>
        <button
          onClick={onDismiss}
          className={`ml-4 font-bold ${colorScheme.button} transition-colors`}
          aria-label={variant === 'error' ? 'Dismiss error message' : 'Dismiss success message'}
        >
          ×
        </button>
      </div>
    </Transition>
  );
};
