import { useEffect, useRef } from 'react';

interface UseKeyboardNavOptions {
  isOpen: boolean;
  onClose: () => void;
  onEscape?: () => void;
}

/**
 * Hook to handle keyboard navigation for dropdowns and modals
 * @param options - Configuration options
 */
export function useKeyboardNav({ isOpen, onClose, onEscape }: UseKeyboardNavOptions) {
  const handlerRef = useRef<((e: KeyboardEvent) => void) | null>(null);

  useEffect(() => {
    if (!isOpen) {
      // Clean up if closed
      if (handlerRef.current) {
        document.removeEventListener('keydown', handlerRef.current);
        handlerRef.current = null;
      }
      return;
    }

    // Create handler
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onEscape ? onEscape() : onClose();
      }
    };

    // Store handler reference
    handlerRef.current = handleKeyDown;

    // Add listener
    document.addEventListener('keydown', handleKeyDown, true); // Use capture phase

    // Cleanup
    return () => {
      if (handlerRef.current) {
        document.removeEventListener('keydown', handlerRef.current, true);
        handlerRef.current = null;
      }
    };
  }, [isOpen, onClose, onEscape]);
}
