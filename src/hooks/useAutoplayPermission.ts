import { useState, useEffect } from 'react';

export function useAutoplayPermission() {
  const [hasUserInteracted, setHasUserInteracted] = useState(false);
  const [autoplayAllowed, setAutoplayAllowed] = useState(false);

  useEffect(() => {
    // Check if user has already interacted
    const userInteracted = sessionStorage.getItem('user-interacted');
    if (userInteracted) {
      setHasUserInteracted(true);
      setAutoplayAllowed(true);
    }

    const handleUserInteraction = () => {
      if (!hasUserInteracted) {
        setHasUserInteracted(true);
        setAutoplayAllowed(true);
        sessionStorage.setItem('user-interacted', 'true');
        
        // Remove listeners after first interaction
        document.removeEventListener('click', handleUserInteraction);
        document.removeEventListener('touch', handleUserInteraction);
        document.removeEventListener('keydown', handleUserInteraction);
      }
    };

    if (!hasUserInteracted) {
      document.addEventListener('click', handleUserInteraction);
      document.addEventListener('touchstart', handleUserInteraction);
      document.addEventListener('keydown', handleUserInteraction);
    }

    return () => {
      document.removeEventListener('click', handleUserInteraction);
      document.removeEventListener('touchstart', handleUserInteraction);
      document.removeEventListener('keydown', handleUserInteraction);
    };
  }, [hasUserInteracted]);

  return { hasUserInteracted, autoplayAllowed };
}