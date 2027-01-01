-- Admin RPCs for Inactive Members & Moderation in Gather

-- 1. Compute last activity timestamp & days inactive for every circle member
create or replace function private.admin_circle_member_activity(p_circle_id bigint default null)
returns table (
  membership_id bigint,
  circle_id bigint,
  circle_name text,
  circle_emoji text,
  user_id uuid,
  display_name text,
  email text,
  avatar_color text,
  role text,
  joined_at timestamptz,
  last_active_at timestamptz,
  days_inactive integer,
  total_actions bigint,
  is_site_owner boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_site_admin() then
    raise exception 'Admin access required';
  end if;

  return query
  with activity as (
    select
      cm.id as membership_id,
      cm.circle_id,
      c.name as circle_name,
      c.emoji as circle_emoji,
      cm.user_id,
      coalesce(p.display_name, split_part(coalesce(u.email::text, 'Friend'), '@', 1)) as display_name,
      u.email::text as email,
      coalesce(p.avatar_color, 'amber') as avatar_color,
      cm.role,
      cm.joined_at,
      greatest(
        cm.joined_at,
        coalesce((select max(pr.created_at) from public.prompt_responses pr where pr.circle_id = cm.circle_id and pr.user_id = cm.user_id), cm.joined_at),
        coalesce((select max(dm.created_at) from public.daily_moments dm where dm.circle_id = cm.circle_id and dm.user_id = cm.user_id), cm.joined_at),
        coalesce((select max(ms.created_at) from public.music_shares ms where ms.circle_id = cm.circle_id and ms.user_id = cm.user_id), cm.joined_at),
        coalesce((select max(pv.created_at) from public.poll_votes pv where pv.circle_id = cm.circle_id and pv.user_id = cm.user_id), cm.joined_at),
        coalesce((select max(co.created_at) from public.comments co where co.circle_id = cm.circle_id and co.user_id = cm.user_id), cm.joined_at),
        coalesce((select max(re.created_at) from public.reactions re where re.circle_id = cm.circle_id and re.user_id = cm.user_id), cm.joined_at)
      ) as last_active_at,
      (
        (select count(*) from public.prompt_responses pr where pr.circle_id = cm.circle_id and pr.user_id = cm.user_id) +
        (select count(*) from public.daily_moments dm where dm.circle_id = cm.circle_id and dm.user_id = cm.user_id) +
        (select count(*) from public.music_shares ms where ms.circle_id = cm.circle_id and ms.user_id = cm.user_id) +
        (select count(*) from public.poll_votes pv where pv.circle_id = cm.circle_id and pv.user_id = cm.user_id) +
        (select count(*) from public.comments co where co.circle_id = cm.circle_id and co.user_id = cm.user_id) +
        (select count(*) from public.reactions re where re.circle_id = cm.circle_id and re.user_id = cm.user_id)
      ) as total_actions,
      exists (
        select 1 from private.site_admins sa
        where sa.user_id = cm.user_id and sa.role = 'owner'
      ) as is_site_owner
    from public.circle_members cm
    join public.circles c on c.id = cm.circle_id
    join auth.users u on u.id = cm.user_id
    left join public.profiles p on p.id = cm.user_id
    where p_circle_id is null or cm.circle_id = p_circle_id
  )
  select
    a.membership_id,
    a.circle_id,
    a.circle_name,
    a.circle_emoji,
    a.user_id,
    a.display_name,
    a.email,
    a.avatar_color,
    a.role,
    a.joined_at,
    a.last_active_at,
    greatest(0, floor(extract(epoch from (now() - a.last_active_at)) / 86400.0)::integer) as days_inactive,
    a.total_actions,
    a.is_site_owner
  from activity a
  order by a.last_active_at asc;
end;
$$;

-- 2. Remove a member from a circle (preserves all past posts/comments/songs/votes)
create or replace function private.admin_remove_circle_member(p_membership_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_is_owner boolean;
begin
  if not private.is_site_admin() then
    raise exception 'Admin access required';
  end if;

  select cm.user_id into v_user_id
  from public.circle_members cm
  where cm.id = p_membership_id;

  if v_user_id is null then
    raise exception 'Membership not found';
  end if;

  select exists (
    select 1 from private.site_admins sa
    where sa.user_id = v_user_id and sa.role = 'owner'
  ) into v_is_owner;

  if v_is_owner then
    raise exception 'Cannot remove the site owner from a circle';
  end if;

  delete from public.circle_members
  where id = p_membership_id;
end;
$$;

revoke all on function private.admin_circle_member_activity(bigint) from public, anon;
revoke all on function private.admin_remove_circle_member(bigint) from public, anon;

grant execute on function private.admin_circle_member_activity(bigint) to authenticated;
grant execute on function private.admin_remove_circle_member(bigint) to authenticated;

-- 3. Public SECURITY INVOKER wrappers
create or replace function public.admin_get_member_activity(p_circle_id bigint default null)
returns table (
  membership_id bigint,
  circle_id bigint,
  circle_name text,
  circle_emoji text,
  user_id uuid,
  display_name text,
  email text,
  avatar_color text,
  role text,
  joined_at timestamptz,
  last_active_at timestamptz,
  days_inactive integer,
  total_actions bigint,
  is_site_owner boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.admin_circle_member_activity(p_circle_id);
$$;

create or replace function public.admin_remove_member_from_circle(p_membership_id bigint)
returns void
language sql
volatile
security invoker
set search_path = ''
as $$
  select private.admin_remove_circle_member(p_membership_id);
$$;

revoke execute on function public.admin_get_member_activity(bigint) from public, anon;
revoke execute on function public.admin_remove_member_from_circle(bigint) from public, anon;

grant execute on function public.admin_get_member_activity(bigint) to authenticated;
grant execute on function public.admin_remove_member_from_circle(bigint) to authenticated;
