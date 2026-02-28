"use client";

import { useState, useCallback } from "react";
import type {
  ClarificationQuestion,
  ClarificationAnswers,
  ResearchPhase,
  ResearchVideo,
  VideoTimestamp,
  SSEEvent,
} from "@/lib/types";
import SearchInput from "@/components/SearchInput";
import ClarificationPanel from "@/components/ClarificationPanel";
import ResearchProgress from "@/components/ResearchProgress";
import ResultsDashboard from "@/components/ResultsDashboard";
import { UserButton } from "@clerk/nextjs";

type AppState = "search" | "clarifying" | "researching" | "completed" | "error";

interface AgentLogEntry {
  id: string;
  agent: string;
  message: string;
  timestamp: Date;
}

export default function Home() {
  // App state
  const [appState, setAppState] = useState<AppState>("search");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Session data
  const [sessionId, setSessionId] = useState<string>("");
  const [subject, setSubject] = useState("");

  // Clarification
  const [questions, setQuestions] = useState<ClarificationQuestion[]>([]);

  // Research progress
  const [phase, setPhase] = useState<ResearchPhase>("planning");
  const [phaseMessage, setPhaseMessage] = useState("Preparing...");
  const [agentLogs, setAgentLogs] = useState<AgentLogEntry[]>([]);

  // Results
  const [videos, setVideos] = useState<ResearchVideo[]>([]);
  const [timestamps, setTimestamps] = useState<Record<string, VideoTimestamp[]>>({});
  const [summary, setSummary] = useState("");

  const addLog = useCallback((agent: string, message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    setAgentLogs((prev) => [
      ...prev,
      { id, agent, message, timestamp: new Date() },
    ]);
  }, []);

  // Phase 1: Submit subject → get clarifying questions
  const handleSubjectSubmit = async (sub: string) => {
    setSubject(sub);
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/clarify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: sub }),
      });

      if (!res.ok) throw new Error("Failed to get clarifying questions");

      const data = await res.json();
      setSessionId(data.sessionId);
      setQuestions(data.questions);
      setAppState("clarifying");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setAppState("error");
    } finally {
      setIsLoading(false);
    }
  };

  // Phase 2: Submit answers → start research SSE stream
  const handleAnswersSubmit = async (answers: ClarificationAnswers) => {
    setIsLoading(true);
    setAppState("researching");
    setVideos([]);
    setTimestamps({});
    setAgentLogs([]);
    setSummary("");
    setPhase("planning");
    setPhaseMessage("Starting research...");

    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, subject, answers }),
      });

      if (!res.ok) throw new Error("Failed to start research");

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response stream");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Process SSE events from buffer
        const lines = buffer.split("\n");
        buffer = lines.pop() || ""; // Keep incomplete line in buffer

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6);
          if (!jsonStr.trim()) continue;

          try {
            const event: SSEEvent = JSON.parse(jsonStr);

            switch (event.type) {
              case "phase":
                setPhase(event.phase);
                setPhaseMessage(event.message);
                break;

              case "agent_log":
                addLog(event.agent, event.message);
                break;

              case "video_found":
                setVideos((prev) => [...prev, event.video]);
                break;

              case "video_updated":
                setVideos((prev) =>
                  prev.map((v) => (v.id === event.video.id ? event.video : v))
                );
                break;

              case "timestamp_found":
                setTimestamps((prev) => ({
                  ...prev,
                  [event.videoId]: [...(prev[event.videoId] || []), event.timestamp],
                }));
                break;

              case "summary":
                setSummary(event.text);
                break;

              case "error":
                setError(event.message);
                break;

              case "done":
                setAppState("completed");
                break;
            }
          } catch {
            // Skip malformed JSON
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Research failed");
      setAppState("error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setAppState("search");
    setSubject("");
    setQuestions([]);
    setVideos([]);
    setTimestamps({});
    setAgentLogs([]);
    setSummary("");
    setError(null);
    setIsLoading(false);
  };

  return (
    <main className="min-h-screen bg-zinc-950">
      {/* Header */}
      <header className="border-b border-zinc-900 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <button onClick={handleReset} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <div className="w-8 h-8 bg-violet-600 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 010 1.972l-11.54 6.347a1.125 1.125 0 01-1.667-.986V5.653z" />
              </svg>
            </div>
            <span className="text-zinc-200 font-semibold">YT Research Agent</span>
          </button>

          <div className="flex items-center gap-4">
            {appState !== "search" && (
              <button
                onClick={handleReset}
                className="text-zinc-500 hover:text-zinc-300 text-sm transition-colors"
              >
                New Search
              </button>
            )}
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "w-8 h-8",
                },
              }}
            />
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="px-6 py-12">
        {/* Error banner */}
        {error && (
          <div className="max-w-2xl mx-auto mb-6 p-4 bg-red-950/50 border border-red-900 rounded-2xl">
            <p className="text-red-400 text-sm">{error}</p>
            <button
              onClick={handleReset}
              className="text-red-400 hover:text-red-300 text-sm underline mt-2"
            >
              Try again
            </button>
          </div>
        )}

        {/* Search state */}
        {appState === "search" && (
          <div className="flex flex-col items-center pt-24 space-y-8">
            <div className="text-center space-y-3">
              <h1 className="text-4xl font-bold text-zinc-100">
                YouTube Research Agent
              </h1>
              <p className="text-zinc-400 text-lg max-w-md">
                Enter a topic and AI agents will find, analyze, and rank the best
                YouTube videos for you.
              </p>
            </div>
            <SearchInput onSubmit={handleSubjectSubmit} isLoading={isLoading} />
          </div>
        )}

        {/* Clarification state */}
        {appState === "clarifying" && (
          <ClarificationPanel
            subject={subject}
            questions={questions}
            onSubmit={handleAnswersSubmit}
            isLoading={isLoading}
          />
        )}

        {/* Researching state */}
        {appState === "researching" && (
          <div className="space-y-6">
            <ResearchProgress
              phase={phase}
              phaseMessage={phaseMessage}
              agentLogs={agentLogs}
            />

            {/* Videos appearing progressively */}
            {videos.length > 0 && (
              <div className="max-w-3xl mx-auto space-y-4">
                <h3 className="text-xs uppercase tracking-wider text-zinc-500 px-1">
                  Videos Found ({videos.length})
                </h3>
                {videos.map((video) => (
                  <div key={video.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
                    <div className="flex gap-4">
                      <img
                        src={video.thumbnail_url}
                        alt={video.title}
                        className="w-32 h-[72px] object-cover rounded-lg shrink-0"
                      />
                      <div>
                        <p className="text-zinc-200 font-medium text-sm">{video.title}</p>
                        <p className="text-zinc-500 text-xs mt-1">{video.channel}</p>
                        <p className="text-zinc-400 text-xs mt-2 line-clamp-2">{video.summary}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Completed state */}
        {appState === "completed" && (
          <ResultsDashboard
            subject={subject}
            summary={summary}
            videos={videos}
            timestamps={timestamps}
          />
        )}
      </div>
    </main>
  );
}
