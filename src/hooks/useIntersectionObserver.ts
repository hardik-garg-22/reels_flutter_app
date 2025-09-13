import { useEffect, useRef, useState } from 'react';

interface UseIntersectionObserverOptions {
  threshold?: number | number[];
  rootMargin?: string;
  onIntersect?: (isIntersecting: boolean, entry: IntersectionObserverEntry) => void;
}

export function useIntersectionObserver(
  options: UseIntersectionObserverOptions = {}
) {
  const { 
    threshold = [0.5, 0.75, 1.0], // Multiple thresholds for better detection
    rootMargin = '-5% 0px -5% 0px', // Optimized for video transitions
    onIntersect 
  } = options;
  
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [intersectionRatio, setIntersectionRatio] = useState(0);
  const targetRef = useRef<HTMLDivElement>(null);
  const lastCallbackRef = useRef<number>(0);

  useEffect(() => {
    const target = targetRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const intersecting = entry.isIntersecting;
        const ratio = entry.intersectionRatio;
        
        // Throttle callbacks for performance
        const now = Date.now();
        if (now - lastCallbackRef.current < 16) return; // ~60fps
        lastCallbackRef.current = now;
        
        setIsIntersecting(intersecting);
        setIntersectionRatio(ratio);
        
        // Only trigger callback on significant changes
        if (Math.abs(ratio - intersectionRatio) > 0.1 || intersecting !== isIntersecting) {
          onIntersect?.(intersecting, entry);
        }
      },
      {
        threshold,
        rootMargin,
      }
    );

    observer.observe(target);

    return () => {
      observer.unobserve(target);
      observer.disconnect();
    };
  }, [threshold, rootMargin, onIntersect, intersectionRatio, isIntersecting]);

  return { 
    isIntersecting, 
    intersectionRatio,
    targetRef,
    isFullyVisible: intersectionRatio >= 0.75
  };
}