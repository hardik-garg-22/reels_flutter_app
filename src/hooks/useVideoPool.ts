import { useRef, useCallback } from 'react';
import { Video } from '../types/video';

interface VideoPreloadData {
  url: string;
  isPreloaded: boolean;
  preloadStarted: number;
}

const PRELOAD_COUNT = 3;

export function useVideoPool() {
  const preloadCacheRef = useRef<Map<string, VideoPreloadData>>(new Map());
  const preloadElementsRef = useRef<Map<string, HTMLVideoElement>>(new Map());

  const preloadVideo = useCallback((video: Video) => {
    if (preloadCacheRef.current.has(video.url)) return;

    // Create invisible video element for preloading
    const videoElement = document.createElement('video');
    videoElement.src = video.url;
    videoElement.preload = 'auto';
    videoElement.muted = true;
    videoElement.style.display = 'none';
    videoElement.playsInline = true;
    
    // Add to DOM to trigger loading
    document.body.appendChild(videoElement);
    
    preloadElementsRef.current.set(video.url, videoElement);
    preloadCacheRef.current.set(video.url, {
      url: video.url,
      isPreloaded: false,
      preloadStarted: Date.now()
    });

    // Mark as preloaded when ready
    videoElement.addEventListener('canplaythrough', () => {
      const cacheEntry = preloadCacheRef.current.get(video.url);
      if (cacheEntry) {
        cacheEntry.isPreloaded = true;
      }
    }, { once: true });

    // Cleanup after some time if not used
    setTimeout(() => {
      const element = preloadElementsRef.current.get(video.url);
      if (element && element.parentNode) {
        document.body.removeChild(element);
        preloadElementsRef.current.delete(video.url);
      }
    }, 60000); // Clean up after 1 minute
  }, []);

  const preloadVideos = useCallback((videos: Video[], currentIndex: number) => {
    // Preload current + next videos
    for (let i = 0; i < PRELOAD_COUNT; i++) {
      const index = (currentIndex + i) % videos.length;
      const video = videos[index];
      
      if (video) {
        // Stagger preloading to avoid overwhelming the network
        setTimeout(() => {
          preloadVideo(video);
        }, i * 100);
      }
    }
  }, [preloadVideo]);

  const isVideoReady = useCallback((url: string): boolean => {
    const cacheEntry = preloadCacheRef.current.get(url);
    return cacheEntry?.isPreloaded || false;
  }, []);

  const getBufferedAmount = useCallback((url: string): number => {
    const element = preloadElementsRef.current.get(url);
    if (!element?.buffered.length) return 0;
    
    const buffered = element.buffered;
    const duration = element.duration;
    
    if (!duration) return 0;
    
    let totalBuffered = 0;
    for (let i = 0; i < buffered.length; i++) {
      totalBuffered += buffered.end(i) - buffered.start(i);
    }
    
    return (totalBuffered / duration) * 100;
  }, []);

  // Cleanup function for when component unmounts
  const cleanup = useCallback(() => {
    preloadElementsRef.current.forEach((element) => {
      if (element.parentNode) {
        document.body.removeChild(element);
      }
    });
    preloadElementsRef.current.clear();
    preloadCacheRef.current.clear();
  }, []);

  return {
    preloadVideos,
    isVideoReady,
    getBufferedAmount,
    cleanup,
    cacheSize: preloadCacheRef.current.size
  };
}