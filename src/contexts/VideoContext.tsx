import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { Video, VideoState, VideoAction } from '../types/video';
import { VideoService } from '../services/VideoService';
import { PaginationService } from '../services/PaginationService';

const initialState: VideoState = {
  videos: [],
  currentIndex: 0,
  isLoading: true,
  hasMore: true,
};

function videoReducer(state: VideoState, action: VideoAction): VideoState {
  switch (action.type) {
    case 'SET_VIDEOS':
      return {
        ...state,
        videos: action.payload,
        isLoading: false,
      };

    case 'ADD_VIDEO':
      // Videos are reshuffled automatically by the service
      return {
        ...state,
        videos: PaginationService.getAllShuffledVideos(),
        currentIndex: 0, // Reset to first video after adding
      };

    case 'TOGGLE_LIKE':
      const newLikeState = VideoService.toggleLike(action.payload);
      return {
        ...state,
        videos: state.videos.map(video =>
          video.id === action.payload
            ? { ...video, isLiked: newLikeState }
            : video
        ),
      };

    case 'TOGGLE_SAVE':
      const newSaveState = VideoService.toggleSave(action.payload);
      return {
        ...state,
        videos: state.videos.map(video =>
          video.id === action.payload
            ? { ...video, isSaved: newSaveState }
            : video
        ),
      };

    case 'INCREMENT_VIEWS':
      const newViewCount = VideoService.incrementViews(action.payload);
      return {
        ...state,
        videos: state.videos.map(video =>
          video.id === action.payload
            ? { ...video, views: newViewCount }
            : video
        ),
      };

    case 'SET_CURRENT_INDEX':
      return {
        ...state,
        currentIndex: action.payload,
      };

    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload,
      };

    case 'SHUFFLE_VIDEOS':
      const shuffled = VideoService.reshuffleVideos();
      return {
        ...state,
        videos: shuffled,
        currentIndex: 0,
      };

    default:
      return state;
  }
}

interface VideoContextType {
  state: VideoState;
  dispatch: React.Dispatch<VideoAction>;
  actions: {
    loadVideos: () => Promise<void>;
    addVideo: (video: Omit<Video, 'id' | 'isLiked' | 'isSaved' | 'views' | 'createdAt'>) => Promise<void>;
    toggleLike: (videoId: string) => void;
    toggleSave: (videoId: string) => void;
    incrementViews: (videoId: string) => void;
    setCurrentIndex: (index: number) => void;
    shuffleVideos: () => void;
  };
}

const VideoContext = createContext<VideoContextType | undefined>(undefined);

export function VideoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(videoReducer, initialState);

  const actions = {
    loadVideos: async () => {
      try {
        dispatch({ type: 'SET_LOADING', payload: true });
        const videos = await VideoService.loadVideos();
        dispatch({ type: 'SET_VIDEOS', payload: videos });
      } catch (error) {
        console.error('Failed to load videos:', error);
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    },

    addVideo: async (video: Omit<Video, 'id' | 'isLiked' | 'isSaved' | 'views' | 'createdAt'>) => {
      try {
        const newVideo = await VideoService.addVideo(video);
        dispatch({ type: 'ADD_VIDEO', payload: newVideo });
      } catch (error) {
        console.error('Failed to add video:', error);
      }
    },

    toggleLike: (videoId: string) => {
      dispatch({ type: 'TOGGLE_LIKE', payload: videoId });
    },

    toggleSave: (videoId: string) => {
      dispatch({ type: 'TOGGLE_SAVE', payload: videoId });
    },

    incrementViews: (videoId: string) => {
      dispatch({ type: 'INCREMENT_VIEWS', payload: videoId });
    },

    setCurrentIndex: (index: number) => {
      dispatch({ type: 'SET_CURRENT_INDEX', payload: index });
    },

    shuffleVideos: () => {
      dispatch({ type: 'SHUFFLE_VIDEOS' });
    },
  };

  // Load videos on mount
  useEffect(() => {
    actions.loadVideos();
  }, []);

  return (
    <VideoContext.Provider value={{ state, dispatch, actions }}>
      {children}
    </VideoContext.Provider>
  );
}

export function useVideo() {
  const context = useContext(VideoContext);
  if (context === undefined) {
    throw new Error('useVideo must be used within a VideoProvider');
  }
  return context;
}