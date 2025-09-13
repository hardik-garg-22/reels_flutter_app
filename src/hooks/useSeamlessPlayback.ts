import { useEffect, useCallback, useRef } from 'react';

interface SeamlessPlaybackOptions {
  isActive: boolean;
  videoElement: HTMLVideoElement | null;
  autoplayAllowed: boolean;
  onTransitionStart?: () => void;
  onTransitionComplete?: () => void;
}

export function useSeamlessPlayback({
  isActive,
  videoElement,
  autoplayAllowed,
  onTransitionStart,
  onTransitionComplete
}: SeamlessPlaybackOptions) {
  const lastActiveRef = useRef(isActive);
  const isTransitioningRef = useRef(false);
  const playbackTimeoutRef = useRef<NodeJS.Timeout>();

  const startPlayback = useCallback(async (element: HTMLVideoElement) => {
    if (!element || isTransitioningRef.current || !autoplayAllowed) return;

    try {
      isTransitioningRef.current = true;
      onTransitionStart?.();

      // Reset video to beginning for clean start
      element.currentTime = 0;

      // Attempt to play
      await element.play();
      
      // Mark transition as complete
      setTimeout(() => {
        isTransitioningRef.current = false;
        onTransitionComplete?.();
      }, 150);

    } catch (error) {
      console.error('Seamless playback error:', error);
      isTransitioningRef.current = false;
      
      // Fallback: ensure muted autoplay
      if (!element.muted) {
        element.muted = true;
        try {
          await element.play();
        } catch (mutedError) {
          console.error('Muted playback also failed:', mutedError);
        }
      }
    }
  }, [autoplayAllowed, onTransitionStart, onTransitionComplete]);

  const stopPlayback = useCallback((element: HTMLVideoElement) => {
    if (!element) return;
    
    element.pause();
    // Reset to beginning for next play
    element.currentTime = 0;
  }, []);

  // Handle active state changes
  useEffect(() => {
    if (!videoElement) return;

    const wasActive = lastActiveRef.current;
    lastActiveRef.current = isActive;

    // Clear any pending timeouts
    if (playbackTimeoutRef.current) {
      clearTimeout(playbackTimeoutRef.current);
    }

    if (isActive && !wasActive && autoplayAllowed) {
      // Becoming active - start playback with small delay for smooth transition
      playbackTimeoutRef.current = setTimeout(() => {
        if (videoElement.readyState >= 2) { // HAVE_CURRENT_DATA
          startPlayback(videoElement);
        } else {
          // Wait for video to load enough data
          const handleCanPlay = () => {
            startPlayback(videoElement);
            videoElement.removeEventListener('canplay', handleCanPlay);
          };
          
          videoElement.addEventListener('canplay', handleCanPlay);
          
          // Backup timeout in case canplay doesn't fire
          setTimeout(() => {
            videoElement.removeEventListener('canplay', handleCanPlay);
            if (videoElement.readyState >= 1) {
              startPlayback(videoElement);
            }
          }, 300);
        }
      }, 50); // Small delay for smoother UX
      
    } else if (!isActive && wasActive) {
      // Becoming inactive - stop playback immediately
      stopPlayback(videoElement);
    }

    return () => {
      if (playbackTimeoutRef.current) {
        clearTimeout(playbackTimeoutRef.current);
      }
    };
  }, [isActive, videoElement, autoplayAllowed, startPlayback, stopPlayback]);

  return {
    isTransitioning: isTransitioningRef.current
  };
}