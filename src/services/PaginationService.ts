import { Video } from '../types/video';

export class PaginationService {
  private static readonly VIDEOS_PER_PAGE = 10;
  private static currentPage = 0;
  private static shuffledOrder: string[] = [];
  private static allVideos: Video[] = [];

  /**
   * Initialize pagination with videos
   */
  static initialize(videos: Video[]): void {
    this.allVideos = [...videos];
    this.shuffleVideos();
    this.currentPage = 0;
  }

  /**
   * Shuffle the video order randomly
   */
  static shuffleVideos(): void {
    this.shuffledOrder = [...this.allVideos.map(v => v.id)];
    
    // Fisher-Yates shuffle algorithm for true randomness
    for (let i = this.shuffledOrder.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.shuffledOrder[i], this.shuffledOrder[j]] = [this.shuffledOrder[j], this.shuffledOrder[i]];
    }
  }

  /**
   * Get current page of videos in shuffled order
   */
  static getCurrentPageVideos(): Video[] {
    if (this.allVideos.length === 0) return [];

    const startIndex = this.currentPage * this.VIDEOS_PER_PAGE;
    const pageVideoIds = this.shuffledOrder.slice(startIndex, startIndex + this.VIDEOS_PER_PAGE);
    
    return pageVideoIds.map(id => 
      this.allVideos.find(video => video.id === id)!
    ).filter(Boolean);
  }

  /**
   * Get all videos in current shuffled order (for infinite scroll)
   */
  static getAllShuffledVideos(): Video[] {
    if (this.allVideos.length === 0) return [];

    return this.shuffledOrder.map(id => 
      this.allVideos.find(video => video.id === id)!
    ).filter(Boolean);
  }

  /**
   * Get next batch of videos (for pagination)
   */
  static getNextPage(): Video[] {
    this.currentPage++;
    
    // If we've reached the end, loop back to beginning with new shuffle
    if (this.currentPage * this.VIDEOS_PER_PAGE >= this.shuffledOrder.length) {
      this.shuffleVideos();
      this.currentPage = 0;
    }
    
    return this.getCurrentPageVideos();
  }

  /**
   * Get video at specific index in shuffled order (with looping)
   */
  static getVideoAtIndex(index: number): Video | null {
    if (this.allVideos.length === 0) return null;

    // Loop infinitely through shuffled videos
    const loopedIndex = index % this.shuffledOrder.length;
    const videoId = this.shuffledOrder[loopedIndex];
    
    return this.allVideos.find(video => video.id === videoId) || null;
  }

  /**
   * Get videos in infinite loop order starting from index
   */
  static getInfiniteVideos(startIndex: number = 0, count: number = 50): Video[] {
    if (this.allVideos.length === 0) return [];

    const videos: Video[] = [];
    
    for (let i = 0; i < count; i++) {
      const video = this.getVideoAtIndex(startIndex + i);
      if (video) {
        videos.push(video);
      }
    }
    
    return videos;
  }

  /**
   * Add new video and reshuffle
   */
  static addVideo(video: Video): void {
    this.allVideos.unshift(video); // Add to beginning
    this.shuffleVideos(); // Reshuffle with new video
    this.currentPage = 0; // Reset to first page
  }

  /**
   * Update existing video
   */
  static updateVideo(videoId: string, updates: Partial<Video>): void {
    const index = this.allVideos.findIndex(v => v.id === videoId);
    if (index !== -1) {
      this.allVideos[index] = { ...this.allVideos[index], ...updates };
    }
  }

  /**
   * Remove video
   */
  static removeVideo(videoId: string): void {
    this.allVideos = this.allVideos.filter(v => v.id !== videoId);
    this.shuffledOrder = this.shuffledOrder.filter(id => id !== videoId);
  }

  /**
   * Get current state info
   */
  static getState() {
    return {
      totalVideos: this.allVideos.length,
      currentPage: this.currentPage,
      videosPerPage: this.VIDEOS_PER_PAGE,
      hasMore: this.allVideos.length > 0 // Always has more due to infinite loop
    };
  }

  /**
   * Force reshuffle (when user requests it)
   */
  static forceReshuffle(): Video[] {
    this.shuffleVideos();
    this.currentPage = 0;
    return this.getAllShuffledVideos();
  }

  /**
   * Reset pagination state
   */
  static reset(): void {
    this.currentPage = 0;
    this.shuffledOrder = [];
    this.allVideos = [];
  }
}