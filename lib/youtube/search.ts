import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic();

export interface YouTubeSearchResult {
  video_id: string;
  title: string;
  channel: string;
  url: string;
  thumbnail_url: string;
  description: string;
}

export async function searchYouTube(
  query: string,
  maxResults = 5
): Promise<YouTubeSearchResult[]> {
  // Use Claude with web search tool to find YouTube videos
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    system: `You are a YouTube video search assistant. Search for YouTube videos matching the query. Return ONLY a JSON array of video results. Each result must have: video_id, title, channel, url, thumbnail_url, description. The video_id is the 11-character ID from the YouTube URL (e.g., "dQw4w9WgXcQ" from youtube.com/watch?v=dQw4w9WgXcQ). For thumbnail_url, use https://i.ytimg.com/vi/{video_id}/hqdefault.jpg. Return up to ${maxResults} results. ONLY output valid JSON, no markdown or explanation.`,
    messages: [{ role: "user", content: `Search YouTube for: ${query}` }],
    tools: [
      { type: "web_search_20250305" as any, name: "web_search" }
    ],
  });

  // Extract text from the response
  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") return [];

  try {
    // Parse JSON from Claude's response - handle markdown code blocks
    let jsonStr = textBlock.text;
    const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) jsonStr = jsonMatch[1];

    const results = JSON.parse(jsonStr.trim());
    if (!Array.isArray(results)) return [];

    return results.slice(0, maxResults).map((r: any) => ({
      video_id: r.video_id || extractVideoId(r.url) || "",
      title: r.title || "Unknown",
      channel: r.channel || "Unknown",
      url: r.url || `https://www.youtube.com/watch?v=${r.video_id}`,
      thumbnail_url: r.thumbnail_url || `https://i.ytimg.com/vi/${r.video_id}/hqdefault.jpg`,
      description: r.description || "",
    }));
  } catch {
    return [];
  }
}

function extractVideoId(url: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:v=|\/)([\w-]{11})(?:\?|&|$)/);
  return match ? match[1] : null;
}
