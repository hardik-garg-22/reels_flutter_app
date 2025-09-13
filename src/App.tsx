import { VideoProvider } from "./contexts/VideoContext";
import { VideoFeed } from "./components/VideoFeed";
import { Toaster } from "./components/ui/sonner";

export default function App() {
  return (
    <div className="dark">
      <VideoProvider>
        <div className="w-full h-screen bg-black overflow-hidden">
          <VideoFeed />
        </div>
        <Toaster />
      </VideoProvider>
    </div>
  );
}