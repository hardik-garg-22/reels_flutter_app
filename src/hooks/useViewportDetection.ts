import { useEffect, useRef, useState, useCallback } from 'react';

interface ViewportEntry {
  index: number;
  element: HTMLElement;
  visibilityRatio: number;
  isVisible: boolean;
}

interface UseViewportDetectionOptions {
  threshold?: number;
  rootMargin?: string;
  onMostVisibleChange?: (index: number) => void;
}

export function useViewportDetection({
  threshold = 0.5,
  rootMargin = '-10% 0px -10% 0px',
  onMostVisibleChange
}: UseViewportDetectionOptions = {}) {
  const [mostVisibleIndex, setMostVisibleIndex] = useState<number>(0);
  const [visibilityMap, setVisibilityMap] = useState<Map<number, ViewportEntry>>(new Map());
  const observerRef = useRef<IntersectionObserver | null>(null);
  const elementRefs = useRef<Map<number, HTMLElement>>(new Map());

  const onMostVisibleChangeRef = useRef(onMostVisibleChange);
  onMostVisibleChangeRef.current = onMostVisibleChange;

  const updateMostVisible = useCallback(() => {
    const entries = Array.from(visibilityMap.values())
      .filter(entry => entry.isVisible)
      .sort((a, b) => b.visibilityRatio - a.visibilityRatio);

    if (entries.length > 0) {
      const newMostVisible = entries[0].index;
      if (newMostVisible !== mostVisibleIndex) {
        setMostVisibleIndex(newMostVisible);
        onMostVisibleChangeRef.current?.(newMostVisible);
      }
    }
  }, [visibilityMap, mostVisibleIndex]);

  // Initialize intersection observer
  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        setVisibilityMap(prev => {
          const newMap = new Map(prev);
          
          entries.forEach(entry => {
            const element = entry.target as HTMLElement;
            const index = parseInt(element.dataset.videoIndex || '0', 10);
            
            newMap.set(index, {
              index,
              element,
              visibilityRatio: entry.intersectionRatio,
              isVisible: entry.isIntersecting && entry.intersectionRatio >= threshold
            });
          });
          
          return newMap;
        });
      },
      {
        threshold: [0, 0.25, 0.5, 0.75, 1.0],
        rootMargin
      }
    );

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [threshold, rootMargin]);

  // Update most visible when visibility map changes
  useEffect(() => {
    updateMostVisible();
  }, [visibilityMap, updateMostVisible]);

  const registerElement = useCallback((index: number, element: HTMLElement | null) => {
    if (!element || !observerRef.current) return;

    // Prevent duplicate registration
    if (elementRefs.current.has(index)) {
      return elementRefs.current.get(index);
    }

    // Set data attribute for tracking
    element.dataset.videoIndex = index.toString();
    
    // Store reference
    elementRefs.current.set(index, element);
    
    // Start observing
    observerRef.current.observe(element);
    
    return () => {
      if (observerRef.current && element) {
        observerRef.current.unobserve(element);
      }
      elementRefs.current.delete(index);
      setVisibilityMap(prev => {
        const newMap = new Map(prev);
        newMap.delete(index);
        return newMap;
      });
    };
  }, []);

  const cleanup = useCallback(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }
    elementRefs.current.clear();
    setVisibilityMap(new Map());
  }, []);

  return {
    mostVisibleIndex,
    visibilityMap,
    registerElement,
    cleanup,
    isElementVisible: (index: number) => visibilityMap.get(index)?.isVisible || false,
    getVisibilityRatio: (index: number) => visibilityMap.get(index)?.visibilityRatio || 0
  };
}