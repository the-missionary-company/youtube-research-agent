-- Research Sessions
create table if not exists research_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  subject text not null,
  clarification_answers jsonb,
  status text not null default 'clarifying',
  summary text,
  research_plan jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Research Videos
create table if not exists research_videos (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references research_sessions(id) on delete cascade,
  video_id text not null,
  title text not null,
  channel text not null,
  url text not null,
  thumbnail_url text not null,
  published_at timestamptz,
  duration text,
  view_count bigint,
  scores jsonb not null default '{}',
  summary text not null default '',
  key_insights jsonb not null default '[]',
  evaluation_notes text,
  created_at timestamptz not null default now()
);

-- Video Timestamps
create table if not exists video_timestamps (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references research_videos(id) on delete cascade,
  timestamp_seconds integer not null,
  label text not null,
  description text not null,
  importance text not null default 'medium',
  constraint valid_importance check (importance in ('high', 'medium', 'low'))
);

-- Indexes
create index if not exists idx_sessions_user on research_sessions(user_id);
create index if not exists idx_videos_session on research_videos(session_id);
create index if not exists idx_timestamps_video on video_timestamps(video_id);

-- Updated_at trigger
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger set_updated_at
  before update on research_sessions
  for each row execute function update_updated_at();
