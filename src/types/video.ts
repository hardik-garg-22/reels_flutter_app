export interface Video {
  id: string;
  url: string;
  thumbnailUrl: string;
  title: string;
  isLiked: boolean;
  isSaved: boolean;
  views: number;
  createdAt: string;
  isLocal?: boolean; // Flag to indicate if this is a local file upload
}

export interface VideoState {
  videos: Video[];
  currentIndex: number;
  isLoading: boolean;
  hasMore: boolean;
}

export type VideoAction =
  | { type: 'SET_VIDEOS'; payload: Video[] }
  | { type: 'ADD_VIDEO'; payload: Video }
  | { type: 'TOGGLE_LIKE'; payload: string }
  | { type: 'TOGGLE_SAVE'; payload: string }
  | { type: 'INCREMENT_VIEWS'; payload: string }
  | { type: 'SET_CURRENT_INDEX'; payload: number }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SHUFFLE_VIDEOS' };