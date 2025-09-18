import { useEffect } from 'react';

/**
 * Custom hook to handle ESC key press for closing modals
 * @param callback - Function to call when ESC is pressed
 * @param isActive - Whether the modal is currently active
 */
export function useEscapeKey(callback: () => void, isActive: boolean = true) {
  useEffect(() => {
    if (!isActive) return;

    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        callback();
      }
    };

    document.addEventListener('keydown', handleEscapeKey);

    return () => {
      document.removeEventListener('keydown', handleEscapeKey);
    };
  }, [callback, isActive]);
}
