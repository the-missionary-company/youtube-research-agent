"use client";

interface YouTubeEmbedProps {
  videoId: string;
  startSeconds?: number;
  title?: string;
  onClose: () => void;
}

export default function YouTubeEmbed({ videoId, startSeconds = 0, title, onClose }: YouTubeEmbedProps) {
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-700 rounded-2xl overflow-hidden w-full max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
          <p className="text-zinc-200 font-medium text-sm truncate">{title || "Video"}</p>
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-200 transition-colors p-1"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Player */}
        <div className="aspect-video">
          <iframe
            src={`https://www.youtube.com/embed/${videoId}?start=${startSeconds}&autoplay=1`}
            title={title || "YouTube video"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full"
          />
        </div>
      </div>
    </div>
  );
}
