-- Author-only Edit support for weekly answers, daily moments, comments, and music shares

-- 1. Add nullable updated_at columns (null = never edited)
alter table public.daily_moments
  add column if not exists updated_at timestamptz;

alter table public.comments
  add column if not exists updated_at timestamptz;

alter table public.music_shares
  add column if not exists updated_at timestamptz;

-- 2. Trigger helper to automatically stamp updated_at on updates
create or replace function private.touch_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_prompt_responses_updated_at on public.prompt_responses;
create trigger trg_prompt_responses_updated_at
  before update on public.prompt_responses
  for each row execute function private.touch_updated_at();

drop trigger if exists trg_daily_moments_updated_at on public.daily_moments;
create trigger trg_daily_moments_updated_at
  before update on public.daily_moments
  for each row execute function private.touch_updated_at();

drop trigger if exists trg_comments_updated_at on public.comments;
create trigger trg_comments_updated_at
  before update on public.comments
  for each row execute function private.touch_updated_at();

drop trigger if exists trg_music_shares_updated_at on public.music_shares;
create trigger trg_music_shares_updated_at
  before update on public.music_shares
  for each row execute function private.touch_updated_at();

-- 3. Strict author-only UPDATE RLS policies for comments and music_shares
-- (prompt_responses and daily_moments already have author-only UPDATE policies)
grant update (content, updated_at) on public.comments to authenticated;
grant update (title, artist, note, song_url, vibe_tag, updated_at) on public.music_shares to authenticated;

drop policy if exists "comments_update_author" on public.comments;
create policy "comments_update_author"
on public.comments for update
to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and (select private.is_circle_member(comments.circle_id))
);

drop policy if exists "music_shares_update_author" on public.music_shares;
create policy "music_shares_update_author"
on public.music_shares for update
to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and (select private.is_circle_member(music_shares.circle_id))
);
