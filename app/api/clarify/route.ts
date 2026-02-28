import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { v4 as uuid } from "uuid";
import { generateClarifyingQuestions } from "@/lib/agent/orchestrator";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { subject } = await request.json();

    if (!subject || typeof subject !== "string" || subject.trim().length === 0) {
      return NextResponse.json({ error: "Subject is required" }, { status: 400 });
    }

    const sessionId = uuid();
    const questions = await generateClarifyingQuestions(subject.trim());

    return NextResponse.json({ sessionId, questions });
  } catch (error) {
    console.error("Clarify error:", error);
    return NextResponse.json(
      { error: "Failed to generate clarifying questions" },
      { status: 500 }
    );
  }
}
