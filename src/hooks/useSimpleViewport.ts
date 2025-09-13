import { useEffect, useRef, useState, useCallback } from 'react';

interface UseSimpleViewportOptions {
  threshold?: number;
  onMostVisibleChange?: (index: number) => void;
}

export function useSimpleViewport({
  threshold = 0.6,
  onMostVisibleChange
}: UseSimpleViewportOptions = {}) {
  const [mostVisibleIndex, setMostVisibleIndex] = useState<number>(0);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const elementsRef = useRef<Map<number, HTMLElement>>(new Map());
  const callbackRef = useRef(onMostVisibleChange);
  
  // Update callback ref without triggering re-initialization
  callbackRef.current = onMostVisibleChange;

  // Initialize observer once
  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        let maxRatio = 0;
        let maxIndex = 0;
        
        entries.forEach(entry => {
          if (entry.isIntersecting && entry.intersectionRatio > maxRatio) {
            maxRatio = entry.intersectionRatio;
            const index = parseInt(entry.target.getAttribute('data-video-index') || '0', 10);
            maxIndex = index;
          }
        });
        
        if (maxRatio >= threshold) {
          setMostVisibleIndex(prev => {
            if (prev !== maxIndex) {
              callbackRef.current?.(maxIndex);
              return maxIndex;
            }
            return prev;
          });
        }
      },
      {
        threshold: [0, 0.25, 0.5, 0.75, 1.0],
        rootMargin: '-5% 0px -5% 0px'
      }
    );

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [threshold]);

  const registerElement = useCallback((index: number, element: HTMLElement | null) => {
    if (!element || !observerRef.current) return;

    // Simple registration without complex checks
    element.setAttribute('data-video-index', index.toString());
    elementsRef.current.set(index, element);
    observerRef.current.observe(element);

    return () => {
      if (observerRef.current && element) {
        observerRef.current.unobserve(element);
        elementsRef.current.delete(index);
      }
    };
  }, []);

  const isElementVisible = useCallback((index: number) => {
    return Math.abs(index - mostVisibleIndex) <= 1;
  }, [mostVisibleIndex]);

  const cleanup = useCallback(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }
    elementsRef.current.clear();
  }, []);

  return {
    mostVisibleIndex,
    registerElement,
    isElementVisible,
    cleanup
  };
}