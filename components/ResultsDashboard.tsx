"use client";

import { useState } from "react";
import type { ResearchVideo, VideoTimestamp } from "@/lib/types";
import VideoCard from "./VideoCard";
import YouTubeEmbed from "./YouTubeEmbed";

interface ResultsDashboardProps {
  subject: string;
  summary: string;
  videos: ResearchVideo[];
  timestamps: Record<string, VideoTimestamp[]>; // keyed by video.id
}

export default function ResultsDashboard({
  subject,
  summary,
  videos,
  timestamps,
}: ResultsDashboardProps) {
  const [embedVideo, setEmbedVideo] = useState<{
    videoId: string;
    seconds: number;
    title: string;
  } | null>(null);

  // Sort by overall score descending
  const sortedVideos = [...videos].sort(
    (a, b) => (b.scores.overall || 0) - (a.scores.overall || 0)
  );

  const handleTimestampClick = (videoId: string, seconds: number) => {
    const video = videos.find((v) => v.video_id === videoId);
    setEmbedVideo({
      videoId,
      seconds,
      title: video?.title || "Video",
    });
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6">
      {/* Summary */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-2 h-2 rounded-full bg-emerald-400" />
          <h2 className="text-xs uppercase tracking-wider text-zinc-500">Research Complete</h2>
        </div>
        <h3 className="text-xl font-bold text-zinc-100 mb-3">{subject}</h3>
        <p className="text-zinc-300 leading-relaxed">{summary}</p>
        <p className="text-zinc-500 text-sm mt-3">{sortedVideos.length} videos analyzed and ranked</p>
      </div>

      {/* Video cards */}
      <div className="space-y-4">
        {sortedVideos.map((video, index) => (
          <div key={video.id} className="relative">
            {index === 0 && (
              <div className="absolute -top-2 -left-2 bg-amber-500 text-black text-[10px] font-bold px-2 py-0.5 rounded-full z-10">
                TOP PICK
              </div>
            )}
            <VideoCard
              video={video}
              timestamps={timestamps[video.id] || []}
              onTimestampClick={handleTimestampClick}
            />
          </div>
        ))}
      </div>

      {/* YouTube embed modal */}
      {embedVideo && (
        <YouTubeEmbed
          videoId={embedVideo.videoId}
          startSeconds={embedVideo.seconds}
          title={embedVideo.title}
          onClose={() => setEmbedVideo(null)}
        />
      )}
    </div>
  );
}
