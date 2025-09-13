import { Heart, Plus, Bookmark, Eye, Play, Pause, Volume2, VolumeX, Loader } from "lucide-react";
import { useAutoplayPermission } from "../hooks/useAutoplayPermission";
import { useVideoController } from "../hooks/useVideoController";
import { useEffect, useState, useRef, useCallback } from "react";
import { Video } from "../types/video";

interface ReelsVideoProps {
  video: Video;
  index: number;
  isActive: boolean;
  isVisible: boolean;
  onLike: () => void;
  onSave: () => void;
  onAdd: () => void;
  onViewIncrement: () => void;
  onRegisterElement: (index: number, element: HTMLElement | null) => (() => void) | undefined;
}

export function ReelsVideo({ 
  video, 
  index,
  isActive,
  isVisible,
  onLike, 
  onSave,
  onAdd,
  onViewIncrement,
  onRegisterElement
}: ReelsVideoProps) {
  const [hasBeenViewed, setHasBeenViewed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  
  const { autoplayAllowed } = useAutoplayPermission();
  
  // Enhanced video controller with stable props
  const { 
    setVideoElement, 
    togglePlayback, 
    toggleMute,
    cleanup: cleanupController
  } = useVideoController({
    video,
    isActive,
    autoplayAllowed,
    onStateChange: useCallback((playing: boolean, loading: boolean, error: boolean) => {
      setIsPlaying(playing);
      setIsLoading(loading);
      setHasError(error);
    }, []) // Empty deps to prevent re-creation
  });
  
  // Register element for viewport detection (only once)
  useEffect(() => {
    if (!containerRef.current) return;
    
    // Register with viewport detection system
    cleanupRef.current = onRegisterElement(index, containerRef.current);
    
    return () => {
      if (cleanupRef.current) {
        cleanupRef.current();
      }
    };
  }, [index, onRegisterElement]);

  // Initialize video controller separately - only once
  useEffect(() => {
    if (!containerRef.current) return;
    
    const videoElement = containerRef.current.querySelector('video') as HTMLVideoElement;
    if (videoElement) {
      setVideoElement(videoElement);
    }
  }, []); // Empty deps - only run once

  // Handle view increment when video becomes visible
  useEffect(() => {
    if (isVisible && !hasBeenViewed) {
      onViewIncrementRef.current();
      setHasBeenViewed(true);
    }
  }, [isVisible, hasBeenViewed]); // Remove onViewIncrement from deps

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupController();
      if (cleanupRef.current) {
        cleanupRef.current();
      }
    };
  }, [cleanupController]);

  const formatViews = (views: number) => {
    if (views < 1000) return views.toString();
    if (views < 1000000) return `${(views / 1000).toFixed(1)}K`;
    return `${(views / 1000000).toFixed(1)}M`;
  };



  // Optimized interaction handlers with stable references
  const onLikeRef = useRef(onLike);
  onLikeRef.current = onLike;
  
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  
  const onViewIncrementRef = useRef(onViewIncrement);
  onViewIncrementRef.current = onViewIncrement;
  
  const handleVolumeToggle = useCallback(() => {
    toggleMute();
    setIsMuted(prev => !prev);
  }, [toggleMute]);

  const handleVideoClick = useCallback(() => {
    togglePlayback();
  }, [togglePlayback]);

  // Instant like/save handlers for immediate UI feedback
  const handleLike = useCallback(() => {
    onLikeRef.current(); // Use stable ref
  }, []);

  const handleSave = useCallback(() => {
    onSaveRef.current(); // Use stable ref
  }, []);

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-screen overflow-hidden bg-black snap-start"
    >
      {/* Video Element Container */}
      <div className="video-container absolute inset-0">
        <video
          key={`${video.id}-${video.url}`} // Stable key that only changes when necessary
          src={video.url}
          poster={video.thumbnailUrl}
          className="w-full h-full object-cover cursor-pointer"
          autoPlay={autoplayAllowed}
          muted={isMuted}
          loop
          playsInline
          preload="auto"
          onClick={handleVideoClick}
          style={{ 
            transition: 'opacity 0.15s ease-out',
            opacity: isLoading ? 0.7 : 1 
          }}
        />
        
        {/* Dark overlay for better text readability */}
        <div className="absolute inset-0 bg-black/20" />
      </div>

      {/* Enhanced loading indicator */}
      {isLoading && (
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
          <div className="text-center">
            <Loader className="w-8 h-8 text-white animate-spin mx-auto mb-2" />
            <div className="text-white/70 text-xs">Loading video...</div>
          </div>
        </div>
      )}

      {/* Error state */}
      {hasError && (
        <div className="absolute inset-0 bg-black flex items-center justify-center">
          <div className="text-center p-8">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Play className="w-8 h-8 text-red-500" />
            </div>
            <p className="text-white text-lg mb-2">Video unavailable</p>
            <p className="text-white/70 text-sm">This video couldn't be loaded</p>
          </div>
        </div>
      )}

      {/* Play/Pause overlay */}
      {!isLoading && !hasError && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {!isPlaying && (
            <div className="bg-black/40 backdrop-blur-sm rounded-full p-6 animate-fade-in">
              <Play className="w-12 h-12 text-white fill-white" />
            </div>
          )}
        </div>
      )}

      {/* Autoplay prompt */}
      {!autoplayAllowed && isActive && !isLoading && !hasError && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
          <div className="text-center p-8">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Play className="w-8 h-8 text-white fill-white" />
            </div>
            <p className="text-white text-lg mb-2">Tap to enable autoplay</p>
            <p className="text-white/70 text-sm">Videos will play automatically after first interaction</p>
          </div>
        </div>
      )}

      {/* Right side action buttons */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-6">
        {/* Like Button - Instant feedback */}
        <button
          onClick={handleLike}
          className="bg-black/40 backdrop-blur-sm rounded-full p-3 hover:bg-black/60 transition-all duration-200 active:scale-95"
        >
          <Heart
            className={`w-8 h-8 transition-all duration-150 ${
              video.isLiked 
                ? "fill-red-500 text-red-500 scale-110" 
                : "text-white hover:text-red-400"
            }`}
          />
        </button>

        {/* Save Button - Instant feedback */}
        <button
          onClick={handleSave}
          className="bg-black/40 backdrop-blur-sm rounded-full p-3 hover:bg-black/60 transition-all duration-200 active:scale-95"
        >
          <Bookmark
            className={`w-7 h-7 transition-all duration-150 ${
              video.isSaved 
                ? "fill-yellow-500 text-yellow-500 scale-110" 
                : "text-white hover:text-yellow-400"
            }`}
          />
        </button>

        {/* Volume Button */}
        <button
          onClick={handleVolumeToggle}
          className="bg-black/40 backdrop-blur-sm rounded-full p-3 hover:bg-black/60 transition-all duration-200 active:scale-95"
        >
          {isMuted ? (
            <VolumeX className="w-7 h-7 text-white hover:text-blue-400 transition-colors duration-200" />
          ) : (
            <Volume2 className="w-7 h-7 text-blue-400 transition-colors duration-200" />
          )}
        </button>

        {/* Views indicator */}
        <div className="bg-black/40 backdrop-blur-sm rounded-full p-3 flex items-center gap-2">
          <Eye className="w-5 h-5 text-white" />
          <span className="text-white text-xs font-medium">
            {formatViews(video.views)}
          </span>
        </div>
      </div>

      {/* Add Button - Bottom Right */}
      <button
        onClick={onAdd}
        className="absolute bottom-20 right-4 bg-white rounded-full p-3 hover:bg-gray-100 transition-colors duration-200 active:scale-95 shadow-lg"
      >
        <Plus className="w-6 h-6 text-black" />
      </button>

      {/* Video Info - Bottom Left */}
      <div className="absolute bottom-4 left-4 right-20">
        <div className="bg-black/40 backdrop-blur-sm rounded-lg px-4 py-3 max-w-fit">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-white text-sm leading-relaxed">
              {video.title}
            </p>
            {video.isLocal && (
              <span className="bg-orange-500/80 text-white text-xs px-2 py-0.5 rounded-full">
                Local
              </span>
            )}
          </div>
          <p className="text-white/70 text-xs">
            {new Date(video.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* Enhanced video status indicator */}
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <div className={`w-3 h-3 rounded-full transition-colors duration-200 ${
          isActive && isVisible && isPlaying ? 'bg-green-500' : 
          isActive && isVisible ? 'bg-yellow-500' : 'bg-gray-500'
        }`} />
        
        {/* Local video indicator */}
        {video.isLocal && (
          <div className="w-2 h-2 rounded-full bg-orange-400" title="Local video" />
        )}
        
        {/* Viewport visibility indicator */}
        {isVisible && (
          <div className="w-2 h-2 rounded-full bg-blue-400" title="In viewport" />
        )}
        
        {/* Active video indicator */}
        {isActive && (
          <div className="w-2 h-2 rounded-full bg-purple-400" title="Active video" />
        )}
      </div>
    </div>
  );
}