// Research session status
export type SessionStatus = "clarifying" | "researching" | "completed" | "error";

// Research session (maps to Supabase table)
export interface ResearchSession {
  id: string;
  user_id: string;
  subject: string;
  clarification_answers: ClarificationAnswers | null;
  status: SessionStatus;
  summary: string | null;
  research_plan: string[] | null; // search queries planned by lead agent
  created_at: string;
  updated_at: string;
}

// Clarification Q&A
export interface ClarificationQuestion {
  id: string;
  question: string;
  type: "multiple_choice" | "free_text";
  options?: string[]; // for multiple choice
}

export interface ClarificationAnswers {
  skill_level: string;
  specific_interests: string;
  time_budget: string;
  additional_context?: string;
}

// Video with scores (maps to Supabase table)
export interface ResearchVideo {
  id: string;
  session_id: string;
  video_id: string; // YouTube video ID
  title: string;
  channel: string;
  url: string;
  thumbnail_url: string;
  published_at: string | null;
  duration: string | null;
  view_count: number | null;
  scores: VideoScores;
  summary: string;
  key_insights: string[];
  evaluation_notes: string | null; // from Tech Evaluator
  created_at: string;
}

export interface VideoScores {
  relevance: number;    // 0-10
  production: number;   // 0-10
  depth: number;        // 0-10
  practical_value: number; // 0-10
  overall: number;      // 0-10 weighted average
}

// Video timestamp (maps to Supabase table)
export interface VideoTimestamp {
  id: string;
  video_id: string; // references ResearchVideo.id
  timestamp_seconds: number;
  label: string;
  description: string;
  importance: "high" | "medium" | "low";
}

// SSE event types sent from server to client
export type SSEEvent =
  | { type: "phase"; phase: ResearchPhase; message: string }
  | { type: "agent_log"; agent: string; message: string }
  | { type: "video_found"; video: ResearchVideo }
  | { type: "video_updated"; video: ResearchVideo } // when scores/evaluation added
  | { type: "timestamp_found"; videoId: string; timestamp: VideoTimestamp }
  | { type: "summary"; text: string }
  | { type: "error"; message: string }
  | { type: "done"; sessionId: string };

export type ResearchPhase =
  | "planning"
  | "searching"
  | "analyzing"
  | "evaluating"
  | "validating"
  | "complete";
