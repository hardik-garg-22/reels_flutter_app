/**
 * Service for handling local file operations and video file processing
 */
export class FileService {
  private static readonly SUPPORTED_VIDEO_TYPES = [
    'video/mp4',
    'video/webm',
    'video/ogg',
    'video/avi',
    'video/mov',
    'video/quicktime',
    'video/x-msvideo'
  ];

  private static readonly MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

  /**
   * Validate if a file is a supported video format
   */
  static isValidVideoFile(file: File): boolean {
    return this.SUPPORTED_VIDEO_TYPES.includes(file.type);
  }

  /**
   * Check if file size is within limits
   */
  static isValidFileSize(file: File): boolean {
    return file.size <= this.MAX_FILE_SIZE;
  }

  /**
   * Create a blob URL from a file for video playback
   */
  static createVideoURL(file: File): string {
    return URL.createObjectURL(file);
  }

  /**
   * Generate a thumbnail from a video file
   */
  static async generateThumbnail(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }

      video.addEventListener('loadedmetadata', () => {
        // Set canvas dimensions to match video aspect ratio (portrait for reels)
        const aspectRatio = video.videoWidth / video.videoHeight;
        if (aspectRatio > 1) {
          // Landscape video - crop to portrait
          canvas.width = 300;
          canvas.height = 400;
        } else {
          // Portrait or square video
          canvas.width = 300;
          canvas.height = Math.round(300 / aspectRatio);
        }

        // Seek to 1 second or 10% of video duration, whichever is smaller
        const seekTime = Math.min(1, video.duration * 0.1);
        video.currentTime = seekTime;
      });

      video.addEventListener('seeked', () => {
        try {
          // Draw video frame to canvas
          const { width: canvasWidth, height: canvasHeight } = canvas;
          const { videoWidth, videoHeight } = video;
          
          // Calculate scaling and positioning for center crop
          const scale = Math.max(canvasWidth / videoWidth, canvasHeight / videoHeight);
          const scaledWidth = videoWidth * scale;
          const scaledHeight = videoHeight * scale;
          const x = (canvasWidth - scaledWidth) / 2;
          const y = (canvasHeight - scaledHeight) / 2;

          ctx.drawImage(video, x, y, scaledWidth, scaledHeight);
          
          // Convert canvas to blob URL
          canvas.toBlob((blob) => {
            if (blob) {
              const thumbnailURL = URL.createObjectURL(blob);
              resolve(thumbnailURL);
            } else {
              reject(new Error('Failed to generate thumbnail blob'));
            }
          }, 'image/jpeg', 0.8);
        } catch (error) {
          reject(error);
        }
      });

      video.addEventListener('error', () => {
        reject(new Error('Failed to load video for thumbnail generation'));
      });

      // Load the video file
      video.src = URL.createObjectURL(file);
      video.load();
    });
  }

  /**
   * Get video duration from file
   */
  static async getVideoDuration(file: File): Promise<number> {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      
      video.addEventListener('loadedmetadata', () => {
        resolve(video.duration);
      });

      video.addEventListener('error', () => {
        reject(new Error('Failed to load video metadata'));
      });

      video.src = URL.createObjectURL(file);
      video.load();
    });
  }

  /**
   * Process a video file and return video data ready for adding to the app
   */
  static async processVideoFile(file: File, customTitle?: string): Promise<{
    url: string;
    thumbnailUrl: string;
    title: string;
    duration: number;
    fileSize: number;
    fileType: string;
  }> {
    // Validate file
    if (!this.isValidVideoFile(file)) {
      throw new Error(`Unsupported video format. Supported formats: ${this.SUPPORTED_VIDEO_TYPES.join(', ')}`);
    }

    if (!this.isValidFileSize(file)) {
      throw new Error(`File size too large. Maximum size: ${Math.round(this.MAX_FILE_SIZE / (1024 * 1024))}MB`);
    }

    try {
      // Generate video URL
      const videoURL = this.createVideoURL(file);
      
      // Generate thumbnail
      const thumbnailURL = await this.generateThumbnail(file);
      
      // Get video duration
      const duration = await this.getVideoDuration(file);
      
      // Generate title
      const title = customTitle || this.generateTitleFromFilename(file.name);

      return {
        url: videoURL,
        thumbnailUrl: thumbnailURL,
        title,
        duration,
        fileSize: file.size,
        fileType: file.type
      };
    } catch (error) {
      throw new Error(`Failed to process video file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate a user-friendly title from filename
   */
  private static generateTitleFromFilename(filename: string): string {
    // Remove file extension
    const nameWithoutExt = filename.replace(/\.[^/.]+$/, '');
    
    // Replace underscores and hyphens with spaces
    const spaced = nameWithoutExt.replace(/[_-]/g, ' ');
    
    // Capitalize first letter of each word
    const titled = spaced.replace(/\w\S*/g, (txt) => 
      txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    );
    
    return titled || 'My Video';
  }

  /**
   * Format file size for display
   */
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Format duration for display
   */
  static formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  /**
   * Clean up blob URLs to prevent memory leaks
   */
  static revokeObjectURL(url: string): void {
    if (url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  }

  /**
   * Get supported file types for file input accept attribute
   */
  static getSupportedFileTypes(): string {
    return this.SUPPORTED_VIDEO_TYPES.join(',');
  }
}