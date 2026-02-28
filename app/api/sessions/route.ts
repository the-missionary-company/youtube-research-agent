import { NextRequest, NextResponse } from "next/server";

// For now, sessions are stored in-memory. Supabase integration comes in Phase 4.
const sessions = new Map<string, any>();

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("id");

  if (sessionId) {
    const session = sessions.get(sessionId);
    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }
    return NextResponse.json(session);
  }

  // Return recent sessions
  const recentSessions = Array.from(sessions.values())
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 20);

  return NextResponse.json({ sessions: recentSessions });
}

export async function POST(request: NextRequest) {
  const session = await request.json();
  sessions.set(session.id, { ...session, created_at: new Date().toISOString() });
  return NextResponse.json({ ok: true });
}
