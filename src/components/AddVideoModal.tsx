import { useState, useRef } from 'react';
import { X, Upload, Link, Image, File, Play, Clock, HardDrive } from 'lucide-react';
import { useVideo } from '../contexts/VideoContext';
import { FileService } from '../services/FileService';
import { toast } from 'sonner@2.0.3';

interface AddVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AddVideoModal({ isOpen, onClose }: AddVideoModalProps) {
  const { actions } = useVideo();
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<{
    url: string;
    thumbnailUrl: string;
    title: string;
    duration: number;
    fileSize: number;
    fileType: string;
  } | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const predefinedVideos = [
    {
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzb2NpYWwlMjBtZWRpYSUyMGNvbnRlbnR8ZW58MXx8fHwxNzU3NzQ2NTkzfDA&ixlib=rb-4.1.0&q=80&w=300&utm_source=figma&utm_medium=referral',
      title: 'For Bigger Fun 🎉',
    },
    {
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2JpbGUlMjBwaG90b2dyYXBoeXxlbnwxfHx8fDE3NTc3NDY1OTN8MA&ixlib=rb-4.1.0&q=80&w=300&utm_source=figma&utm_medium=referral',
      title: 'For Bigger Joyrides 🎢',
    },
    {
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx2aWRlbyUyMGVkaXRpbmd8ZW58MXx8fHwxNzU3NzQ2NTkzfDA&ixlib=rb-4.1.0&q=80&w=300&utm_source=figma&utm_medium=referral',
      title: 'Tears of Steel ⚡',
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim() || !url.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsSubmitting(true);
    
    try {
      await actions.addVideo({
        url: url.trim(),
        thumbnailUrl: url.trim(),
        title: title.trim(),
      });
      
      toast.success('Video added successfully!');
      resetForm();
      onClose();
    } catch (error) {
      toast.error('Failed to add video');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePredefinedVideo = async (video: typeof predefinedVideos[0]) => {
    setIsSubmitting(true);
    
    try {
      await actions.addVideo({
        url: video.url,
        thumbnailUrl: video.thumbnailUrl,
        title: video.title,
      });
      
      toast.success('Video added successfully!');
      resetForm();
      onClose();
    } catch (error) {
      toast.error('Failed to add video');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingFile(true);
    
    try {
      if (!FileService.isValidVideoFile(file)) {
        toast.error('Please select a valid video file (MP4, WebM, MOV, etc.)');
        return;
      }

      if (!FileService.isValidFileSize(file)) {
        toast.error('File size too large. Maximum size is 100MB');
        return;
      }

      const processedVideo = await FileService.processVideoFile(file);
      
      setSelectedFile(file);
      setFilePreview(processedVideo);
      setTitle(processedVideo.title);
      
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to process video file');
      console.error('File processing error:', error);
    } finally {
      setIsProcessingFile(false);
    }
  };

  const handleFileUpload = async () => {
    if (!filePreview || !selectedFile) {
      toast.error('Please select a video file first');
      return;
    }

    setIsSubmitting(true);
    
    try {
      await actions.addVideo({
        url: filePreview.url,
        thumbnailUrl: filePreview.thumbnailUrl,
        title: title.trim() || filePreview.title,
      });
      
      toast.success('Video uploaded successfully!');
      resetForm();
      onClose();
    } catch (error) {
      toast.error('Failed to upload video');
      console.error('Upload error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setUrl('');
    setSelectedFile(null);
    setFilePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const clearFileSelection = () => {
    if (filePreview) {
      // Clean up blob URLs to prevent memory leaks
      FileService.revokeObjectURL(filePreview.url);
      FileService.revokeObjectURL(filePreview.thumbnailUrl);
    }
    setSelectedFile(null);
    setFilePreview(null);
    setTitle('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Cleanup on unmount or close
  const handleClose = () => {
    if (filePreview) {
      FileService.revokeObjectURL(filePreview.url);
      FileService.revokeObjectURL(filePreview.thumbnailUrl);
    }
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold">Add New Video</h2>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-80px)]">
          {/* Local File Upload */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
              <HardDrive className="w-4 h-4" />
              Upload from Device
            </h3>
            
            {!filePreview ? (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={FileService.getSupportedFileTypes()}
                  onChange={handleFileSelect}
                  className="hidden"
                  disabled={isProcessingFile}
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isProcessingFile}
                  className="w-full border-2 border-dashed border-gray-300 rounded-lg p-8 hover:border-blue-400 transition-colors disabled:opacity-50 text-center"
                >
                  <div className="flex flex-col items-center gap-3">
                    {isProcessingFile ? (
                      <>
                        <div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
                        <p className="text-sm text-gray-600">Processing video...</p>
                      </>
                    ) : (
                      <>
                        <Upload className="w-8 h-8 text-gray-400" />
                        <div>
                          <p className="text-sm font-medium text-gray-700">Click to upload video</p>
                          <p className="text-xs text-gray-500 mt-1">MP4, WebM, MOV up to 100MB</p>
                        </div>
                      </>
                    )}
                  </div>
                </button>
              </div>
            ) : (
              <div className="border border-gray-200 rounded-lg p-4 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                    <img 
                      src={filePreview.thumbnailUrl} 
                      alt="Video thumbnail"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {selectedFile?.name}
                    </p>
                    <div className="flex items-center gap-4 mt-1 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <File className="w-3 h-3" />
                        {FileService.formatFileSize(filePreview.fileSize)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {FileService.formatDuration(filePreview.duration)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={clearFileSelection}
                    className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <X className="w-4 h-4 text-gray-500" />
                  </button>
                </div>
                
                <div>
                  <label htmlFor="fileTitle" className="block text-sm font-medium text-gray-700 mb-2">
                    Video Title
                  </label>
                  <input
                    id="fileTitle"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter video title..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>
                
                <button
                  onClick={handleFileUpload}
                  disabled={isSubmitting}
                  className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      Upload Video
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Quick Add Options */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
              <Image className="w-4 h-4" />
              Quick Add
            </h3>
            <div className="grid gap-3">
              {predefinedVideos.map((video, index) => (
                <button
                  key={index}
                  onClick={() => handlePredefinedVideo(video)}
                  disabled={isSubmitting}
                  className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left disabled:opacity-50"
                >
                  <div className="w-12 h-12 bg-gray-200 rounded-lg flex-shrink-0 overflow-hidden">
                    <img 
                      src={video.thumbnailUrl} 
                      alt={video.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {video.title}
                    </p>
                    <p className="text-xs text-gray-500">Tap to add</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white text-gray-500">or</span>
            </div>
          </div>

          {/* Custom Video Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <h3 className="text-sm font-medium text-gray-700 flex items-center gap-2">
              <Link className="w-4 h-4" />
              Add Custom Video
            </h3>
            
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                Video Title
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter video title..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="url" className="block text-sm font-medium text-gray-700 mb-2">
                Video URL
              </label>
              <input
                id="url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/video.mp4"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-black text-white py-3 rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Add Video
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}