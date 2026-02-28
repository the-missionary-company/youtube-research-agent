import { YoutubeTranscript } from "youtube-transcript";

export interface TranscriptSegment {
  text: string;
  offset: number;   // ms
  duration: number;  // ms
}

export async function getTranscript(videoId: string): Promise<TranscriptSegment[]> {
  try {
    const segments = await YoutubeTranscript.fetchTranscript(videoId);
    return segments.map((s) => ({
      text: s.text,
      offset: s.offset,
      duration: s.duration,
    }));
  } catch {
    return []; // transcript unavailable (private, no captions, etc.)
  }
}

export function formatTranscriptForLLM(segments: TranscriptSegment[], maxChars = 15000): string {
  let result = "";
  for (const seg of segments) {
    const timestamp = formatTimestamp(seg.offset / 1000);
    const line = `[${timestamp}] ${seg.text}\n`;
    if (result.length + line.length > maxChars) break;
    result += line;
  }
  return result;
}

export function formatTimestamp(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}
