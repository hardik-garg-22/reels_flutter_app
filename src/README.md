# Short Video Feed App

A scrollable short-video feed application inspired by Instagram Reels and TikTok, built with React, TypeScript, and Tailwind CSS.

## 🎯 Features

### Core Functionality
- **Vertical scrolling feed** - One video per screen with smooth snap scrolling
- **Auto-play/pause** - Videos play when visible, pause when off-screen
- **Viewport detection** - Uses Intersection Observer for performance
- **Preloading** - Next video preloads for seamless transitions
- **Infinite scroll** - Videos loop in random order

### User Interactions
- **Like videos** - Heart button with instant UI feedback
- **Save videos** - Bookmark functionality
- **View tracking** - Automatic view count increment
- **Add new content** - Plus button with modal interface

### State Management
- **Centralized state** - React Context + useReducer pattern
- **Persistent storage** - Local storage for likes, views, and videos
- **Optimistic updates** - Instant UI feedback for better UX

### Performance
- **Smooth playback** - Target 100-300ms video start time
- **Memory management** - Proper cleanup of video controllers
- **Efficient rendering** - Only visible videos are active

## 🏗️ Architecture

```
/
├── components/
│   ├── VideoFeed.tsx          # Main scrolling container
│   ├── ReelsVideo.tsx         # Individual video component
│   └── AddVideoModal.tsx      # Video upload interface
├── contexts/
│   └── VideoContext.tsx       # Central state management
├── services/
│   └── VideoService.ts        # Local storage & data management
├── hooks/
│   └── useIntersectionObserver.ts  # Viewport detection
├── types/
│   └── video.ts               # TypeScript interfaces
└── App.tsx                    # Root component
```

### Key Components

#### VideoContext
- Manages global video state using useReducer
- Handles likes, saves, views, and video order
- Provides actions for all video operations

#### VideoService
- Handles local storage persistence
- Manages mock data and shuffling
- Tracks user interactions (likes, views)

#### VideoFeed
- Implements scroll-based video switching
- Manages active video detection
- Handles preloading logic

#### ReelsVideo
- Individual video display component
- Intersection Observer integration
- User interaction handling

## 🚀 Quick Start

1. **Run the application**
   ```bash
   # Application starts automatically in development
   ```

2. **Interact with videos**
   - Scroll vertically to navigate between videos
   - Tap heart to like/unlike
   - Tap bookmark to save/unsave
   - Tap plus button to add new videos

3. **Add new content**
   - Use quick-add buttons for predefined content
   - Or add custom videos with URL and title

## 💾 Data Persistence

The app uses browser localStorage to persist:
- **Video metadata** - Title, URL, creation date
- **User interactions** - Likes and saves
- **View counts** - Per-video view tracking
- **Video order** - Shuffled feed state

Storage keys:
- `reels_videos` - Video list and metadata
- `reels_likes` - User like status per video
- `reels_views` - View count per video

## 🎨 UI/UX Design

### Layout
- **Full-screen videos** - Each video fills the entire viewport
- **Floating controls** - Right-side action buttons
- **Bottom overlay** - Video title and metadata
- **Status indicators** - Play state and view counts

### Interactions
- **Scroll to navigate** - Smooth snap scrolling between videos
- **Tap to interact** - Like, save, and add actions
- **Visual feedback** - Animations and state changes
- **Loading states** - Spinners and skeleton screens

### Accessibility
- **Semantic HTML** - Proper button and heading usage
- **Focus management** - Keyboard navigation support
- **Screen reader friendly** - Alt text and ARIA labels

## 🔧 Technical Implementation

### Performance Optimizations
- **Intersection Observer** - Efficient viewport detection
- **Image preloading** - Next video thumbnail prefetch
- **Optimistic updates** - Instant UI feedback
- **Memory cleanup** - Proper component unmounting

### State Management Pattern
```typescript
// Central state with useReducer
const [state, dispatch] = useReducer(videoReducer, initialState);

// Action-based updates
dispatch({ type: 'TOGGLE_LIKE', payload: videoId });

// Persistent storage integration
VideoService.toggleLike(videoId);
```

### Viewport Detection
```typescript
// Custom hook for intersection observation
const { isIntersecting, targetRef } = useIntersectionObserver({
  threshold: 0.7,
  onIntersect: (intersecting) => {
    if (intersecting) startVideo();
    else pauseVideo();
  }
});
```

## 🔄 Future Enhancements

### Core Features
- [ ] **Real video support** - Replace images with actual video elements
- [ ] **Better preloading** - Video buffering and quality optimization
- [ ] **Gesture controls** - Swipe gestures for navigation
- [ ] **Audio controls** - Mute/unmute functionality

### Advanced Features
- [ ] **User authentication** - Login and user profiles
- [ ] **Comments system** - Video comments and replies
- [ ] **Upload functionality** - Record and upload videos
- [ ] **Social features** - Follow users, share videos
- [ ] **Analytics** - Detailed view and engagement metrics

### Technical Improvements
- [ ] **Server sync** - Backend API integration
- [ ] **PWA support** - Offline-first with service workers
- [ ] **Performance monitoring** - Analytics and error tracking
- [ ] **A/B testing** - Feature flags and experiments

## 📱 Browser Support

- **Modern browsers** - Chrome, Firefox, Safari, Edge
- **Mobile optimized** - Touch gestures and responsive design
- **Progressive enhancement** - Graceful degradation for older browsers

## 🛠️ Development

The app is built with modern React patterns:
- **Functional components** with hooks
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **Local storage** for persistence

Key development principles:
- **Component composition** over inheritance
- **Unidirectional data flow** with Context
- **Separation of concerns** between UI and logic
- **Performance-first** optimization approach