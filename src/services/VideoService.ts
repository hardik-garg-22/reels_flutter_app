import { Video } from '../types/video';
import { PaginationService } from './PaginationService';

const STORAGE_KEY = 'reels_videos';
const LIKES_KEY = 'reels_likes';
const SAVES_KEY = 'reels_saves';
const VIEWS_KEY = 'reels_views';

export class VideoService {
  private static sampleVideos: Omit<Video, 'id' | 'isLiked' | 'isSaved' | 'views' | 'createdAt'>[] = [
    {
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1746276584005-77376a4af877?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx2ZXJ0aWNhbCUyMHBob25lJTIwdmlkZW8lMjBwb3J0cmFpdHxlbnwxfHx8fDE3NTc3NDYzMzh8MA&ixlib=rb-4.1.0&q=80&w=300&utm_source=figma&utm_medium=referral',
      title: 'Big Buck Bunny 🐰',
    },
    {
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1750233894598-6b7db500a3e1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2JpbGUlMjB2aWRlbyUyMGNvbnRlbnQlMjBwb3J0cmFpdHxlbnwxfHx8fDE3NTc3NDY1OTJ8MA&ixlib=rb-4.1.0&q=80&w=300&utm_source=figma&utm_medium=referral',
      title: 'Elephants Dream 🐘',
    },
    {
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1712331669095-c845e0b4cacf?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzb2NpYWwlMjBtZWRpYSUyMHZpZGVvJTIwdmVydGljYWx8ZW58MXx8fHwxNzU3NzQ2NTkyfDA&ixlib=rb-4.1.0&q=80&w=300&utm_source=figma&utm_medium=referral',
      title: 'For Bigger Blazes 🔥',
    },
    {
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1573916159477-3195bcde1dc7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzbWFydHBob25lJTIwdmlkZW8lMjByZWNvcmRpbmd8ZW58MXx8fHwxNzU3NzQ2NTkzfDA&ixlib=rb-4.1.0&q=80&w=300&utm_source=figma&utm_medium=referral',
      title: 'For Bigger Escapes 🌄',
    },
    {
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1587981862622-6416dd2e0399?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzYW1wbGUlMjB2aWRlbyUyMGZpbGV8ZW58MXx8fHwxNzU3NzQ2ODk3fDA&ixlib=rb-4.1.0&q=80&w=300&utm_source=figma&utm_medium=referral',
      title: 'Sintel ⚔️',
    },
  ];

  /**
   * Load all videos and initialize pagination
   */
  static async loadVideos(): Promise<Video[]> {
    // Simulate network delay
    await this.delay(100);

    try {
      const storedVideos = localStorage.getItem(STORAGE_KEY);
      let videos: Video[];
      
      if (storedVideos) {
        const parsed = JSON.parse(storedVideos);
        videos = Array.isArray(parsed) ? this.hydrateVideosWithMetadata(parsed) : [];
      } else {
        // Initialize with sample videos if no stored data
        videos = this.sampleVideos.map(video => ({
          ...video,
          id: this.generateId(),
          isLiked: false,
          isSaved: false,
          views: Math.floor(Math.random() * 10000),
          createdAt: new Date().toISOString(),
        }));
        
        this.saveVideos(videos);
      }
      
      // Initialize pagination service
      PaginationService.initialize(videos);
      
      // Return videos in shuffled order for infinite scroll
      return PaginationService.getAllShuffledVideos();
    } catch (error) {
      console.error('Failed to load videos from storage:', error);
      return [];
    }
  }

  /**
   * Get infinite scroll videos starting from index
   */
  static getInfiniteVideos(startIndex: number = 0, count: number = 50): Video[] {
    return PaginationService.getInfiniteVideos(startIndex, count);
  }

  /**
   * Save videos to storage (base data only)
   */
  private static saveVideos(videos: Video[]): void {
    try {
      // Save base video data without metadata that changes frequently
      const baseVideos = videos.map(({ isLiked, isSaved, views, ...video }) => video);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(baseVideos));
    } catch (error) {
      console.error('Failed to save videos to storage:', error);
    }
  }

  /**
   * Hydrate videos with metadata from separate storage
   */
  private static hydrateVideosWithMetadata(baseVideos: any[]): Video[] {
    const likes = this.getLikesMap();
    const saves = this.getSavesMap();
    const views = this.getViewsMap();

    return baseVideos.map(video => ({
      ...video,
      isLiked: likes.has(video.id),
      isSaved: saves.has(video.id),
      views: views.get(video.id) || 0
    }));
  }

  /**
   * Clean up blob URLs for local videos
   */
  static cleanupBlobURL(url: string): void {
    if (url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  }

  /**
   * Add new video and reshuffle
   */
  static async addVideo(video: Omit<Video, 'id' | 'isLiked' | 'isSaved' | 'views' | 'createdAt'>): Promise<Video> {
    const newVideo: Video = {
      ...video,
      id: this.generateId(),
      isLiked: false,
      isSaved: false,
      views: 0,
      createdAt: new Date().toISOString(),
      isLocal: video.url.startsWith('blob:'), // Mark as local if it's a blob URL
    };

    // Add to pagination service (which will reshuffle)
    PaginationService.addVideo(newVideo);
    
    // Update storage
    const allVideos = PaginationService.getAllShuffledVideos();
    this.saveVideos(allVideos);

    return newVideo;
  }

  /**
   * Toggle like with instant UI update and background persistence
   */
  static toggleLike(videoId: string): boolean {
    const likes = this.getLikesMap();
    const isLiked = likes.has(videoId);
    
    if (isLiked) {
      likes.delete(videoId);
    } else {
      likes.add(videoId);
    }
    
    // Update pagination service
    PaginationService.updateVideo(videoId, { isLiked: !isLiked });
    
    // Persist to storage asynchronously
    this.persistLikes(likes);
    
    return !isLiked;
  }

  /**
   * Toggle save with instant UI update
   */
  static toggleSave(videoId: string): boolean {
    const saves = this.getSavesMap();
    const isSaved = saves.has(videoId);
    
    if (isSaved) {
      saves.delete(videoId);
    } else {
      saves.add(videoId);
    }
    
    // Update pagination service
    PaginationService.updateVideo(videoId, { isSaved: !isSaved });
    
    // Persist to storage asynchronously
    this.persistSaves(saves);
    
    return !isSaved;
  }

  /**
   * Increment views with throttling to avoid spam
   */
  static incrementViews(videoId: string): number {
    const views = this.getViewsMap();
    const currentViews = views.get(videoId) || 0;
    const newViews = currentViews + 1;
    
    views.set(videoId, newViews);
    
    // Update pagination service
    PaginationService.updateVideo(videoId, { views: newViews });
    
    // Throttled persistence (every 5 views or after 5 seconds)
    this.throttledPersistViews(videoId, views);
    
    return newViews;
  }

  /**
   * Force reshuffle videos
   */
  static reshuffleVideos(): Video[] {
    return PaginationService.forceReshuffle();
  }

  // Private helper methods for metadata management
  private static getLikesMap(): Set<string> {
    try {
      const likes = localStorage.getItem(LIKES_KEY);
      return likes ? new Set(JSON.parse(likes)) : new Set();
    } catch {
      return new Set();
    }
  }

  private static getSavesMap(): Set<string> {
    try {
      const saves = localStorage.getItem(SAVES_KEY);
      return saves ? new Set(JSON.parse(saves)) : new Set();
    } catch {
      return new Set();
    }
  }

  private static getViewsMap(): Map<string, number> {
    try {
      const views = localStorage.getItem(VIEWS_KEY);
      return views ? new Map(Object.entries(JSON.parse(views))) : new Map();
    } catch {
      return new Map();
    }
  }

  private static persistLikes(likes: Set<string>): void {
    try {
      localStorage.setItem(LIKES_KEY, JSON.stringify([...likes]));
    } catch (error) {
      console.error('Failed to persist likes:', error);
    }
  }

  private static persistSaves(saves: Set<string>): void {
    try {
      localStorage.setItem(SAVES_KEY, JSON.stringify([...saves]));
    } catch (error) {
      console.error('Failed to persist saves:', error);
    }
  }

  private static viewsPersistTimeout: NodeJS.Timeout | null = null;
  private static pendingViewsUpdates = new Map<string, number>();

  private static throttledPersistViews(videoId: string, views: Map<string, number>): void {
    this.pendingViewsUpdates.set(videoId, views.get(videoId) || 0);
    
    if (this.viewsPersistTimeout) {
      clearTimeout(this.viewsPersistTimeout);
    }
    
    this.viewsPersistTimeout = setTimeout(() => {
      try {
        const currentViews = this.getViewsMap();
        this.pendingViewsUpdates.forEach((count, id) => {
          currentViews.set(id, count);
        });
        
        const viewsObject = Object.fromEntries(currentViews);
        localStorage.setItem(VIEWS_KEY, JSON.stringify(viewsObject));
        
        this.pendingViewsUpdates.clear();
        this.viewsPersistTimeout = null;
      } catch (error) {
        console.error('Failed to persist views:', error);
      }
    }, 2000); // Persist views every 2 seconds
  }

  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private static generateId(): string {
    return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
  }
}