import { useEffect, useRef, useCallback } from 'react';
import { Video } from '../types/video';

interface VideoController {
  video: HTMLVideoElement;
  isPlaying: boolean;
  cleanup: () => void;
}

interface UseVideoControllerOptions {
  video: Video;
  isActive: boolean;
  autoplayAllowed: boolean;
  onStateChange?: (isPlaying: boolean, isLoading: boolean, hasError: boolean) => void;
}

export function useVideoController({
  video,
  isActive,
  autoplayAllowed,
  onStateChange
}: UseVideoControllerOptions) {
  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;
  
  // Stable references to prevent re-initialization
  const videoIdRef = useRef(video.id);
  const videoUrlRef = useRef(video.url);
  
  // Only update if video ID or URL actually changes
  if (video.id !== videoIdRef.current || video.url !== videoUrlRef.current) {
    videoIdRef.current = video.id;
    videoUrlRef.current = video.url;
  }
  const controllerRef = useRef<VideoController | null>(null);
  const videoElementRef = useRef<HTMLVideoElement | null>(null);
  const lastActiveRef = useRef(isActive);
  const timeoutRefs = useRef<Set<NodeJS.Timeout>>(new Set());

  // Clean timeout helper
  const addTimeout = useCallback((timeout: NodeJS.Timeout) => {
    timeoutRefs.current.add(timeout);
    return timeout;
  }, []);

  const clearAllTimeouts = useCallback(() => {
    timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
    timeoutRefs.current.clear();
  }, []);

  // Initialize video element and controller
  const initializeController = useCallback((videoElement: HTMLVideoElement) => {
    if (controllerRef.current) return controllerRef.current;

    let isPlaying = false;
    let isLoading = true;
    let hasError = false;

    const updateState = () => {
      const newIsPlaying = !videoElement.paused;
      const newIsLoading = videoElement.readyState < 3; // HAVE_FUTURE_DATA
      const newHasError = videoElement.error !== null;

      if (isPlaying !== newIsPlaying || isLoading !== newIsLoading || hasError !== newHasError) {
        isPlaying = newIsPlaying;
        isLoading = newIsLoading;
        hasError = newHasError;
        onStateChangeRef.current?.(isPlaying, isLoading, hasError);
      }
    };

    const handlePlay = () => updateState();
    const handlePause = () => updateState();
    const handleLoadedData = () => updateState();
    const handleError = () => updateState();
    const handleWaiting = () => updateState();
    const handleCanPlay = () => updateState();

    // Attach event listeners
    videoElement.addEventListener('play', handlePlay);
    videoElement.addEventListener('pause', handlePause);
    videoElement.addEventListener('loadeddata', handleLoadedData);
    videoElement.addEventListener('error', handleError);
    videoElement.addEventListener('waiting', handleWaiting);
    videoElement.addEventListener('canplay', handleCanPlay);

    const controller: VideoController = {
      video: videoElement,
      isPlaying: false,
      cleanup: () => {
        videoElement.removeEventListener('play', handlePlay);
        videoElement.removeEventListener('pause', handlePause);
        videoElement.removeEventListener('loadeddata', handleLoadedData);
        videoElement.removeEventListener('error', handleError);
        videoElement.removeEventListener('waiting', handleWaiting);
        videoElement.removeEventListener('canplay', handleCanPlay);
      }
    };

    controllerRef.current = controller;
    return controller;
  }, []);

  // Play video with error handling
  const playVideo = useCallback(async (videoElement: HTMLVideoElement) => {
    if (!videoElement || !autoplayAllowed) return false;

    try {
      // Reset to beginning for clean start
      videoElement.currentTime = 0;
      await videoElement.play();
      return true;
    } catch (error) {
      console.warn('Play failed, trying muted:', error);
      
      // Fallback: try muted playback
      if (!videoElement.muted) {
        videoElement.muted = true;
        try {
          await videoElement.play();
          return true;
        } catch (mutedError) {
          console.error('Muted playback also failed:', mutedError);
          return false;
        }
      }
      return false;
    }
  }, [autoplayAllowed]);

  // Pause video
  const pauseVideo = useCallback((videoElement: HTMLVideoElement) => {
    if (!videoElement) return;
    
    videoElement.pause();
    videoElement.currentTime = 0;
  }, []);

  // Handle active state changes - use stable video reference
  useEffect(() => {
    const videoElement = videoElementRef.current;
    if (!videoElement) return;

    const controller = initializeController(videoElement);
    const wasActive = lastActiveRef.current;
    lastActiveRef.current = isActive;

    clearAllTimeouts();

    if (isActive && !wasActive) {
      // Becoming active - start playback with small delay for smooth transition
      const timeout = addTimeout(setTimeout(async () => {
        if (videoElement.readyState >= 2) { // HAVE_CURRENT_DATA
          await playVideo(videoElement);
        } else {
          // Wait for video to load enough data
          const handleCanPlay = async () => {
            await playVideo(videoElement);
            videoElement.removeEventListener('canplay', handleCanPlay);
          };
          
          videoElement.addEventListener('canplay', handleCanPlay);
          
          // Backup timeout
          const backupTimeout = addTimeout(setTimeout(() => {
            videoElement.removeEventListener('canplay', handleCanPlay);
            if (videoElement.readyState >= 1) {
              playVideo(videoElement);
            }
          }, 300));
        }
      }, 50));
      
    } else if (!isActive && wasActive) {
      // Becoming inactive - pause immediately
      pauseVideo(videoElement);
    }
  }, [isActive, autoplayAllowed, initializeController, playVideo, pauseVideo, addTimeout, clearAllTimeouts]);

  // Separate effect for video source changes only
  useEffect(() => {
    const videoElement = videoElementRef.current;
    if (!videoElement) return;
    
    // Only update video source if URL actually changed
    if (videoElement.src !== video.url) {
      videoElement.src = video.url;
      videoElement.load(); // Reload with new source
    }
  }, [video.id, video.url]); // Only depend on ID and URL, not the whole video object

  // Set video element reference
  const setVideoElement = useCallback((element: HTMLVideoElement | null) => {
    videoElementRef.current = element;
  }, []);

  // Manual play/pause toggle
  const togglePlayback = useCallback(async () => {
    const videoElement = videoElementRef.current;
    if (!videoElement) return false;

    if (videoElement.paused) {
      return await playVideo(videoElement);
    } else {
      pauseVideo(videoElement);
      return false;
    }
  }, [playVideo, pauseVideo]);

  // Toggle mute
  const toggleMute = useCallback(() => {
    const videoElement = videoElementRef.current;
    if (!videoElement) return;

    videoElement.muted = !videoElement.muted;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearAllTimeouts();
      if (controllerRef.current) {
        controllerRef.current.cleanup();
        controllerRef.current = null;
      }
    };
  }, [clearAllTimeouts]);

  return {
    setVideoElement,
    togglePlayback,
    toggleMute,
    isActive,
    cleanup: () => {
      clearAllTimeouts();
      if (controllerRef.current) {
        controllerRef.current.cleanup();
        controllerRef.current = null;
      }
    }
  };
}