import React, { useEffect } from 'react';
import { Transition } from '@headlessui/react';

interface SuccessDisplayProps {
  message: string | null;
  onDismiss: () => void;
  autoHideDuration?: number;
}

export const SuccessDisplay: React.FC<SuccessDisplayProps> = ({
  message,
  onDismiss,
  autoHideDuration = 5000
}) => {
  const isVisible = !!message;

  // Auto-dismiss after specified duration
  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        onDismiss();
      }, autoHideDuration);

      return () => clearTimeout(timer);
    }
  }, [isVisible, onDismiss, autoHideDuration]);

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
        className="flex items-center justify-between p-4 mb-4 rounded-md border bg-green-100 text-green-800 border-green-500"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <p className="flex-1">{message}</p>
        <button
          onClick={onDismiss}
          className="ml-4 font-bold text-green-600 hover:text-green-800 transition-colors"
          aria-label="Dismiss success message"
        >
          ×
        </button>
      </div>
    </Transition>
  );
};
