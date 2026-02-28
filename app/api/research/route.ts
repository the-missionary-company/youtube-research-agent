import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createResearchStream } from "@/lib/agent/orchestrator";
import type { ClarificationAnswers } from "@/lib/types";

export const maxDuration = 300; // 5 min timeout for Vercel

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const { sessionId, subject, answers } = await request.json();

    if (!sessionId || !subject || !answers) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const stream = createResearchStream(
      sessionId,
      subject,
      answers as ClarificationAnswers
    );

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "X-Session-Id": sessionId,
      },
    });
  } catch (error) {
    console.error("Research error:", error);
    return new Response(JSON.stringify({ error: "Research failed" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
