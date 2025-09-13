import { useEffect, useState, useRef, useCallback } from 'react';
import { ReelsVideo } from './ReelsVideo';
import { useVideo } from '../contexts/VideoContext';
import { AddVideoModal } from './AddVideoModal';
import { useVideoPool } from '../hooks/useVideoPool';
import { useSimpleViewport } from '../hooks/useSimpleViewport';

export function VideoFeed() {
  const { state, actions } = useVideo();
  const [showAddModal, setShowAddModal] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentActiveIndex, setCurrentActiveIndex] = useState(0);
  const { preloadVideos, cleanup } = useVideoPool();
  
  // Stable references to prevent re-initialization
  const setCurrentIndexRef = useRef(actions.setCurrentIndex);
  setCurrentIndexRef.current = actions.setCurrentIndex;
  
  const preloadVideosRef = useRef(preloadVideos);
  preloadVideosRef.current = preloadVideos;
  
  // Simple viewport detection for precise video playing
  const { 
    mostVisibleIndex, 
    registerElement, 
    cleanup: cleanupViewport,
    isElementVisible 
  } = useSimpleViewport({
    threshold: 0.6,
    onMostVisibleChange: useCallback((index: number) => {
      setCurrentActiveIndex(index);
      setCurrentIndexRef.current(index);
      if (state.videos.length > 0) {
        preloadVideosRef.current(state.videos, index);
      }
    }, [])
  });

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanup();
      cleanupViewport();
    };
  }, [cleanup, cleanupViewport]);

  // Initialize preloading and thumbnail prefetching
  useEffect(() => {
    if (state.videos.length > 0) {
      // Preload videos around current index
      preloadVideos(state.videos, mostVisibleIndex);
      
      // Prefetch thumbnails for nearby videos
      state.videos.forEach((video, index) => {
        if (Math.abs(index - mostVisibleIndex) <= 2) {
          const img = new Image();
          img.src = video.thumbnailUrl;
        }
      });
    }
  }, [state.videos.length, mostVisibleIndex, preloadVideos]); // Only depend on length, not the whole array

  const handleAddVideo = () => {
    setShowAddModal(true);
  };

  if (state.isLoading) {
    return (
      <div className="w-full h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto" />
          <p className="text-white mt-4">Loading videos...</p>
        </div>
      </div>
    );
  }

  if (state.videos.length === 0) {
    return (
      <div className="w-full h-screen bg-black flex items-center justify-center">
        <div className="text-center px-8">
          <h2 className="text-white text-xl mb-4">No videos yet</h2>
          <p className="text-white/70 mb-6">Add your first video to get started</p>
          <button
            onClick={handleAddVideo}
            className="bg-white text-black px-6 py-3 rounded-full hover:bg-gray-100 transition-colors"
          >
            Add Video
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div 
        ref={containerRef}
        className="w-full h-screen overflow-y-auto snap-y snap-mandatory scrollbar-hide"
        style={{ 
          scrollBehavior: 'smooth',
          transform: 'translateZ(0)', // Force hardware acceleration
          willChange: 'scroll-position' // Optimize for scrolling
        }}
      >
        {state.videos.map((video, index) => (
          <ReelsVideo
            key={video.id}
            video={video}
            index={index}
            isActive={index === mostVisibleIndex}
            isVisible={isElementVisible(index)}
            onLike={() => actions.toggleLike(video.id)}
            onSave={() => actions.toggleSave(video.id)}
            onAdd={handleAddVideo}
            onViewIncrement={() => actions.incrementViews(video.id)}
            onRegisterElement={registerElement}
          />
        ))}
      </div>

      <AddVideoModal 
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
      />

      {/* Navigation help - only show on first load */}
      {state.videos.length > 1 && mostVisibleIndex === 0 && (
        <div className="absolute bottom-32 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-sm rounded-full px-4 py-2 animate-bounce">
          <p className="text-white text-sm">Scroll up for more videos</p>
        </div>
      )}
    </>
  );
}