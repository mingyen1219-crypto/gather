-- Public, non-sensitive invite teaser lookup for /login?next=/join/[code]

create or replace function private.public_invite_teaser(p_code text)
returns table (
  circle_id bigint,
  name text,
  description text,
  emoji text,
  cover_theme text,
  cover_image_url text,
  member_count bigint,
  week_label text,
  current_question text,
  response_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_clean text := upper(trim(coalesce(p_code, '')));
begin
  if v_clean = '' then
    return;
  end if;

  return query
  select
    c.id as circle_id,
    c.name,
    c.description,
    c.emoji,
    c.cover_theme,
    c.cover_image_url,
    (select count(*) from public.circle_members cm where cm.circle_id = c.id) as member_count,
    wp.week_label,
    wp.question as current_question,
    case
      when wp.id is not null then (
        select count(*) from public.prompt_responses pr where pr.prompt_id = wp.id
      )
      else 0::bigint
    end as response_count
  from public.circles c
  left join lateral (
    select p.id, p.week_label, p.question
    from public.weekly_prompts p
    where p.circle_id = c.id and p.is_active = true
    order by p.created_at desc
    limit 1
  ) wp on true
  where upper(c.invite_code) = v_clean
  limit 1;
end;
$$;

revoke all on function private.public_invite_teaser(text) from public;
grant execute on function private.public_invite_teaser(text) to anon, authenticated;

create or replace function public.get_public_invite_teaser(p_code text)
returns table (
  circle_id bigint,
  name text,
  description text,
  emoji text,
  cover_theme text,
  cover_image_url text,
  member_count bigint,
  week_label text,
  current_question text,
  response_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.public_invite_teaser(p_code);
$$;

revoke all on function public.get_public_invite_teaser(text) from public;
grant execute on function public.get_public_invite_teaser(text) to anon, authenticated;
