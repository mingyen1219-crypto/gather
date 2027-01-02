-- Privacy-first RPC to return ONLY the circle creator's display_name for an invite code
-- Does NOT expose circle name, cover photo, posts, or member emails.

create or replace function public.get_invite_host_name(p_invite_code text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.display_name
  from public.circles c
  join public.profiles p on p.id = c.created_by
  where upper(c.invite_code) = upper(trim(coalesce(p_invite_code, '')))
    and trim(coalesce(p_invite_code, '')) <> ''
  limit 1;
$$;

revoke all on function public.get_invite_host_name(text) from public;
grant execute on function public.get_invite_host_name(text) to anon, authenticated;
