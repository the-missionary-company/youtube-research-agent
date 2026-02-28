import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/client";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerClient();
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("id");

    if (sessionId) {
      const { data: session, error } = await supabase
        .from("research_sessions")
        .select("*")
        .eq("id", sessionId)
        .eq("user_id", userId)
        .single();

      if (error || !session) {
        return NextResponse.json({ error: "Session not found" }, { status: 404 });
      }

      // Also fetch videos for this session
      const { data: videos } = await supabase
        .from("research_videos")
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: true });

      // Fetch timestamps for all videos
      const videoIds = (videos || []).map((v) => v.id);
      const { data: timestamps } = videoIds.length > 0
        ? await supabase
            .from("video_timestamps")
            .select("*")
            .in("video_id", videoIds)
        : { data: [] };

      return NextResponse.json({ session, videos: videos || [], timestamps: timestamps || [] });
    }

    // Return recent sessions for this user
    const { data: sessions, error } = await supabase
      .from("research_sessions")
      .select("id, subject, status, summary, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      console.error("Sessions fetch error:", error);
      return NextResponse.json({ error: "Failed to fetch sessions" }, { status: 500 });
    }

    return NextResponse.json({ sessions: sessions || [] });
  } catch (error) {
    console.error("Sessions error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const session = await request.json();
    const supabase = createServerClient();

    const { error } = await supabase
      .from("research_sessions")
      .upsert({
        id: session.id,
        user_id: userId,
        subject: session.subject,
        clarification_answers: session.clarification_answers,
        status: session.status || "clarifying",
        summary: session.summary,
        research_plan: session.research_plan,
      });

    if (error) {
      console.error("Session save error:", error);
      return NextResponse.json({ error: "Failed to save session" }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Session save error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
