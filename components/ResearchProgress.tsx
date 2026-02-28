"use client";

import type { ResearchPhase } from "@/lib/types";

interface AgentLogEntry {
  id: string;
  agent: string;
  message: string;
  timestamp: Date;
}

interface ResearchProgressProps {
  phase: ResearchPhase;
  phaseMessage: string;
  agentLogs: AgentLogEntry[];
}

const PHASES: { key: ResearchPhase; label: string; icon: string }[] = [
  { key: "planning", label: "Planning", icon: "📋" },
  { key: "searching", label: "Searching", icon: "🔍" },
  { key: "analyzing", label: "Analyzing", icon: "🧠" },
  { key: "evaluating", label: "Evaluating", icon: "⚖️" },
  { key: "validating", label: "Validating", icon: "✅" },
  { key: "complete", label: "Complete", icon: "🎉" },
];

export default function ResearchProgress({
  phase,
  phaseMessage,
  agentLogs,
}: ResearchProgressProps) {
  const currentIdx = PHASES.findIndex((p) => p.key === phase);

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      {/* Phase indicator */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          {PHASES.map((p, i) => {
            const isActive = i === currentIdx;
            const isComplete = i < currentIdx;
            return (
              <div key={p.key} className="flex items-center">
                <div
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? "bg-violet-600/20 text-violet-300 border border-violet-500/30"
                      : isComplete
                      ? "bg-emerald-600/10 text-emerald-400"
                      : "text-zinc-600"
                  }`}
                >
                  <span>{isComplete ? "✓" : p.icon}</span>
                  <span className="hidden sm:inline">{p.label}</span>
                </div>
                {i < PHASES.length - 1 && (
                  <div
                    className={`w-4 sm:w-8 h-px mx-1 ${
                      i < currentIdx ? "bg-emerald-500/40" : "bg-zinc-800"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
        <p className="text-zinc-300 text-center">{phaseMessage}</p>
      </div>

      {/* Agent activity log */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 max-h-64 overflow-y-auto">
        <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-3 px-2">Agent Activity</h3>
        <div className="space-y-1">
          {agentLogs.map((log) => (
            <div key={log.id} className="flex items-start gap-3 px-2 py-1.5 rounded-lg hover:bg-zinc-800/50 transition-colors">
              <span className="text-violet-400 text-xs font-mono mt-0.5 shrink-0 min-w-[100px]">
                {log.agent}
              </span>
              <span className="text-zinc-400 text-sm">{log.message}</span>
            </div>
          ))}
          {phase !== "complete" && (
            <div className="flex items-center gap-2 px-2 py-1.5">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
                <div className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse [animation-delay:0.2s]" />
                <div className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse [animation-delay:0.4s]" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
