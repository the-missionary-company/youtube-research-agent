// Database types matching Supabase schema
export interface Database {
  public: {
    Tables: {
      research_sessions: {
        Row: {
          id: string;
          user_id: string;
          subject: string;
          clarification_answers: Record<string, string> | null;
          status: string;
          summary: string | null;
          research_plan: string[] | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subject: string;
          clarification_answers?: Record<string, string> | null;
          status?: string;
          summary?: string | null;
          research_plan?: string[] | null;
        };
        Update: Partial<Database["public"]["Tables"]["research_sessions"]["Insert"]>;
      };
      research_videos: {
        Row: {
          id: string;
          session_id: string;
          video_id: string;
          title: string;
          channel: string;
          url: string;
          thumbnail_url: string;
          published_at: string | null;
          duration: string | null;
          view_count: number | null;
          scores: Record<string, number>;
          summary: string;
          key_insights: string[];
          evaluation_notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          video_id: string;
          title: string;
          channel: string;
          url: string;
          thumbnail_url: string;
          published_at?: string | null;
          duration?: string | null;
          view_count?: number | null;
          scores: Record<string, number>;
          summary: string;
          key_insights: string[];
          evaluation_notes?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["research_videos"]["Insert"]>;
      };
      video_timestamps: {
        Row: {
          id: string;
          video_id: string;
          timestamp_seconds: number;
          label: string;
          description: string;
          importance: string;
        };
        Insert: {
          id?: string;
          video_id: string;
          timestamp_seconds: number;
          label: string;
          description: string;
          importance: string;
        };
        Update: Partial<Database["public"]["Tables"]["video_timestamps"]["Insert"]>;
      };
    };
  };
}
