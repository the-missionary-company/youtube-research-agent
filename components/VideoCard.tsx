"use client";

import { useState } from "react";
import type { ResearchVideo, VideoTimestamp } from "@/lib/types";

interface VideoCardProps {
  video: ResearchVideo;
  timestamps: VideoTimestamp[];
  onTimestampClick: (videoId: string, seconds: number) => void;
}

function ScoreBadge({ label, score }: { label: string; score: number }) {
  const color = score >= 8 ? "text-emerald-400" : score >= 6 ? "text-yellow-400" : "text-zinc-500";
  return (
    <div className="flex flex-col items-center">
      <span className={`text-lg font-bold ${color}`}>{score.toFixed(1)}</span>
      <span className="text-[10px] text-zinc-500 uppercase tracking-wider">{label}</span>
    </div>
  );
}

export default function VideoCard({ video, timestamps, onTimestampClick }: VideoCardProps) {
  const [expanded, setExpanded] = useState(false);
  const sortedTimestamps = [...timestamps].sort((a, b) => a.timestamp_seconds - b.timestamp_seconds);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden hover:border-zinc-700 transition-colors">
      {/* Thumbnail + basic info */}
      <div className="flex gap-4 p-4">
        <a href={video.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
          <img
            src={video.thumbnail_url}
            alt={video.title}
            className="w-40 h-[90px] object-cover rounded-lg"
          />
        </a>
        <div className="flex-1 min-w-0">
          <a
            href={video.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-zinc-100 font-medium hover:text-violet-400 transition-colors line-clamp-2"
          >
            {video.title}
          </a>
          <p className="text-zinc-500 text-sm mt-1">{video.channel}</p>
          <div className="flex items-center gap-4 mt-2">
            <ScoreBadge label="Overall" score={video.scores.overall} />
            <ScoreBadge label="Depth" score={video.scores.depth} />
            <ScoreBadge label="Practical" score={video.scores.practical_value} />
            <ScoreBadge label="Relevance" score={video.scores.relevance} />
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="px-4 pb-3">
        <p className="text-zinc-400 text-sm">{video.summary}</p>
      </div>

      {/* Expand button */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full py-2.5 text-sm text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 transition-colors border-t border-zinc-800 flex items-center justify-center gap-1"
      >
        {expanded ? "Show less" : `Show insights & ${sortedTimestamps.length} timestamps`}
        <svg
          className={`w-4 h-4 transition-transform ${expanded ? "rotate-180" : ""}`}
          fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t border-zinc-800 p-4 space-y-4">
          {/* Key insights */}
          {video.key_insights.length > 0 && (
            <div>
              <h4 className="text-xs uppercase tracking-wider text-zinc-500 mb-2">Key Insights</h4>
              <ul className="space-y-1.5">
                {video.key_insights.map((insight, i) => (
                  <li key={i} className="flex gap-2 text-sm text-zinc-300">
                    <span className="text-violet-400 shrink-0">→</span>
                    {insight}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Evaluation notes */}
          {video.evaluation_notes && (
            <div>
              <h4 className="text-xs uppercase tracking-wider text-zinc-500 mb-2">Tech Evaluation</h4>
              <p className="text-sm text-zinc-400 bg-zinc-800/50 rounded-lg p-3">{video.evaluation_notes}</p>
            </div>
          )}

          {/* Timestamps */}
          {sortedTimestamps.length > 0 && (
            <div>
              <h4 className="text-xs uppercase tracking-wider text-zinc-500 mb-2">Key Timestamps</h4>
              <div className="space-y-1">
                {sortedTimestamps.map((ts) => (
                  <button
                    key={ts.id}
                    onClick={() => onTimestampClick(video.video_id, ts.timestamp_seconds)}
                    className="w-full flex items-start gap-3 px-3 py-2 rounded-lg hover:bg-zinc-800 transition-colors text-left group"
                  >
                    <span className="text-violet-400 font-mono text-sm shrink-0 group-hover:text-violet-300">
                      {formatTime(ts.timestamp_seconds)}
                    </span>
                    <div className="min-w-0">
                      <span className="text-zinc-200 text-sm font-medium">{ts.label}</span>
                      <p className="text-zinc-500 text-xs mt-0.5">{ts.description}</p>
                    </div>
                    {ts.importance === "high" && (
                      <span className="text-amber-400 text-xs shrink-0">★</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
