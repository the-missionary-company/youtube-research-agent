import Anthropic from "@anthropic-ai/sdk";
import { v4 as uuid } from "uuid";
import type {
  SSEEvent,
  ResearchVideo,
  VideoTimestamp,
  ClarificationQuestion,
  ClarificationAnswers,
} from "@/lib/types";
import { searchYouTube } from "@/lib/youtube/search";
import { getTranscript, formatTranscriptForLLM } from "@/lib/youtube/transcript";
import {
  LEAD_AGENT_CLARIFY_PROMPT,
  LEAD_AGENT_PLAN_PROMPT,
  getResearcherPrompt,
  TECH_EVALUATOR_PROMPT,
  QA_VALIDATOR_PROMPT,
} from "./prompts";

const anthropic = new Anthropic();

// Helper: send SSE event
function sendSSE(
  controller: ReadableStreamDefaultController,
  event: SSEEvent
) {
  const data = JSON.stringify(event);
  controller.enqueue(new TextEncoder().encode(`data: ${data}\n\n`));
}

// Helper: call Claude and parse JSON response
async function callClaude(
  systemPrompt: string,
  userMessage: string,
  model: string = "claude-sonnet-4-6"
): Promise<any> {
  const response = await anthropic.messages.create({
    model,
    max_tokens: 8192,
    system: systemPrompt,
    messages: [{ role: "user", content: userMessage }],
  });

  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") return null;

  try {
    let jsonStr = textBlock.text;
    // Strip markdown code blocks if present
    const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) jsonStr = jsonMatch[1];
    return JSON.parse(jsonStr.trim());
  } catch {
    return null;
  }
}

// Phase 1: Generate clarifying questions
export async function generateClarifyingQuestions(
  subject: string
): Promise<ClarificationQuestion[]> {
  const result = await callClaude(
    LEAD_AGENT_CLARIFY_PROMPT,
    `Research subject: "${subject}"`
  );
  if (!Array.isArray(result)) {
    return [
      { id: "1", question: "What is your skill level with this topic?", type: "multiple_choice", options: ["Beginner", "Intermediate", "Advanced"] },
      { id: "2", question: "What specific aspects interest you most?", type: "free_text" },
      { id: "3", question: "How much time do you have to watch videos?", type: "multiple_choice", options: ["Under 30 minutes", "30-60 minutes", "1-2 hours", "No limit"] },
    ];
  }
  return result;
}

// Phase 2: Full research pipeline (returns SSE stream)
export function createResearchStream(
  sessionId: string,
  subject: string,
  answers: ClarificationAnswers
): ReadableStream {
  return new ReadableStream({
    async start(controller) {
      try {
        await runResearchPipeline(controller, sessionId, subject, answers);
      } catch (error) {
        sendSSE(controller, {
          type: "error",
          message: error instanceof Error ? error.message : "Research failed",
        });
      } finally {
        sendSSE(controller, { type: "done", sessionId });
        controller.close();
      }
    },
  });
}

async function runResearchPipeline(
  controller: ReadableStreamDefaultController,
  sessionId: string,
  subject: string,
  answers: ClarificationAnswers
) {
  const allVideos: ResearchVideo[] = [];

  // === PHASE: Planning ===
  sendSSE(controller, { type: "phase", phase: "planning", message: "Creating research plan..." });
  sendSSE(controller, { type: "agent_log", agent: "Lead Agent", message: `Planning research for: "${subject}"` });

  const context = `Subject: "${subject}"
User's skill level: ${answers.skill_level}
Specific interests: ${answers.specific_interests}
Time budget: ${answers.time_budget}
${answers.additional_context ? `Additional context: ${answers.additional_context}` : ""}`;

  const searchQueries = await callClaude(LEAD_AGENT_PLAN_PROMPT, context);
  if (!Array.isArray(searchQueries) || searchQueries.length === 0) {
    sendSSE(controller, { type: "error", message: "Failed to generate search plan" });
    return;
  }

  sendSSE(controller, {
    type: "agent_log",
    agent: "Lead Agent",
    message: `Research plan: ${searchQueries.length} search queries created`,
  });

  // === PHASE: Searching ===
  sendSSE(controller, { type: "phase", phase: "searching", message: "Searching YouTube..." });

  // Search in parallel (all queries at once)
  const searchPromises = searchQueries.map(async (query: string, i: number) => {
    sendSSE(controller, {
      type: "agent_log",
      agent: `Researcher ${i + 1}`,
      message: `Searching: "${query}"`,
    });

    const results = await searchYouTube(query, 3);
    sendSSE(controller, {
      type: "agent_log",
      agent: `Researcher ${i + 1}`,
      message: `Found ${results.length} videos for "${query}"`,
    });
    return results;
  });

  const allSearchResults = await Promise.all(searchPromises);
  const flatResults = allSearchResults.flat();

  // Deduplicate by video_id
  const seen = new Set<string>();
  const uniqueResults = flatResults.filter((r) => {
    if (!r.video_id || seen.has(r.video_id)) return false;
    seen.add(r.video_id);
    return true;
  });

  sendSSE(controller, {
    type: "agent_log",
    agent: "Lead Agent",
    message: `Found ${uniqueResults.length} unique videos. Analyzing...`,
  });

  // === PHASE: Analyzing ===
  sendSSE(controller, { type: "phase", phase: "analyzing", message: "Analyzing video content..." });

  // Analyze each video (with transcript)
  const analyzePromises = uniqueResults.map(async (result) => {
    sendSSE(controller, {
      type: "agent_log",
      agent: "Researcher",
      message: `Analyzing: "${result.title}"`,
    });

    // Get transcript
    const segments = await getTranscript(result.video_id);
    const transcriptText = segments.length > 0
      ? formatTranscriptForLLM(segments)
      : "(No transcript available)";

    // Analyze with Claude
    const analysis = await callClaude(
      getResearcherPrompt(subject),
      `Video: "${result.title}" by ${result.channel}
URL: ${result.url}
Description: ${result.description}

Transcript:
${transcriptText}`
    );

    const video: ResearchVideo = {
      id: uuid(),
      session_id: sessionId,
      video_id: result.video_id,
      title: result.title,
      channel: result.channel,
      url: result.url,
      thumbnail_url: result.thumbnail_url,
      published_at: null,
      duration: null,
      view_count: null,
      scores: analysis?.scores || { relevance: 5, production: 5, depth: 5, practical_value: 5, overall: 5 },
      summary: analysis?.summary || "Analysis pending.",
      key_insights: analysis?.key_insights || [],
      evaluation_notes: null,
      created_at: new Date().toISOString(),
    };

    // Send video to client immediately
    sendSSE(controller, { type: "video_found", video });

    // Send timestamps
    const timestamps: VideoTimestamp[] = (analysis?.timestamps || []).map((t: any) => ({
      id: uuid(),
      video_id: video.id,
      timestamp_seconds: t.timestamp_seconds || 0,
      label: t.label || "",
      description: t.description || "",
      importance: t.importance || "medium",
    }));

    for (const ts of timestamps) {
      sendSSE(controller, { type: "timestamp_found", videoId: video.id, timestamp: ts });
    }

    return { video, timestamps };
  });

  const analyzedResults = await Promise.all(analyzePromises);
  for (const { video } of analyzedResults) {
    allVideos.push(video);
  }

  // === PHASE: Evaluating ===
  sendSSE(controller, { type: "phase", phase: "evaluating", message: "Tech evaluation in progress..." });
  sendSSE(controller, { type: "agent_log", agent: "Tech Evaluator", message: "Reviewing technical accuracy and depth..." });

  const videoSummaries = allVideos.map((v) => ({
    video_id: v.video_id,
    title: v.title,
    summary: v.summary,
    scores: v.scores,
    key_insights: v.key_insights,
  }));

  const evaluation = await callClaude(
    TECH_EVALUATOR_PROMPT,
    `Subject: "${subject}"\n\nVideos found:\n${JSON.stringify(videoSummaries, null, 2)}`
  );

  // Apply evaluation notes
  if (evaluation && typeof evaluation === "object") {
    for (const video of allVideos) {
      const eval_ = evaluation[video.video_id];
      if (eval_) {
        video.evaluation_notes = eval_.evaluation_notes || null;
        if (eval_.adjusted_scores) {
          video.scores = { ...video.scores, ...eval_.adjusted_scores };
        }
        sendSSE(controller, { type: "video_updated", video });
      }
    }
  }

  // === PHASE: Validating ===
  sendSSE(controller, { type: "phase", phase: "validating", message: "QA validation..." });
  sendSSE(controller, { type: "agent_log", agent: "QA Validator", message: "Cross-checking findings and identifying gaps..." });

  const validation = await callClaude(
    QA_VALIDATOR_PROMPT,
    `Subject: "${subject}"\nUser context: ${JSON.stringify(answers)}\n\nAll videos:\n${JSON.stringify(
      allVideos.map((v) => ({
        video_id: v.video_id,
        title: v.title,
        channel: v.channel,
        summary: v.summary,
        scores: v.scores,
        key_insights: v.key_insights,
        evaluation_notes: v.evaluation_notes,
      })),
      null,
      2
    )}`
  );

  if (validation?.gaps?.length > 0) {
    sendSSE(controller, {
      type: "agent_log",
      agent: "QA Validator",
      message: `Research gaps identified: ${validation.gaps.join("; ")}`,
    });
  }

  // === PHASE: Complete ===
  sendSSE(controller, { type: "phase", phase: "complete", message: "Research complete!" });

  const summaryText = validation?.summary || `Found and analyzed ${allVideos.length} videos on "${subject}".`;
  sendSSE(controller, { type: "summary", text: summaryText });
}
