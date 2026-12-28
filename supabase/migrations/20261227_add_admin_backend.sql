-- Admin Backend System for Gather
-- Sets up private site_admins table, site_settings, admin RLS policies, and RPCs.

-- 1. Private site_admins table (non-exposed schema, cannot be mutated via Data API)
create table if not exists private.site_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('owner', 'admin')),
  created_at timestamptz not null default now()
);

-- Grant site owner access to mingyen1219@gmail.com
insert into private.site_admins (user_id, role)
select id, 'owner'
from auth.users
where email = 'mingyen1219@gmail.com'
on conflict (user_id) do update set role = 'owner';

-- 2. Private admin check helper (explicit auth.uid() check, non-exposed schema)
create or replace function private.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when (select auth.uid()) is null then false
    else exists (
      select 1
      from private.site_admins sa
      where sa.user_id = (select auth.uid())
    )
  end;
$$;

revoke execute on function private.is_site_admin() from public, anon;
grant execute on function private.is_site_admin() to authenticated;

-- Public SECURITY INVOKER wrapper for frontend checks
create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select private.is_site_admin();
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 3. Site Settings singleton table
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  site_name text not null default 'Gather' check (char_length(trim(site_name)) between 1 and 60),
  tagline text not null default 'Weekly rituals & life lately' check (char_length(tagline) <= 120),
  announcement_banner text not null default '' check (char_length(announcement_banner) <= 300),
  announcement_active boolean not null default false,
  allow_public_signup boolean not null default true,
  default_prompt_day smallint not null default 0 check (default_prompt_day between 0 and 6),
  updated_at timestamptz not null default now()
);

drop trigger if exists site_settings_set_updated_at on public.site_settings;
create trigger site_settings_set_updated_at
before update on public.site_settings
for each row execute function public.set_updated_at();

insert into public.site_settings (id)
values (1)
on conflict (id) do nothing;

alter table public.site_settings enable row level security;

create policy "site_settings_select_authenticated"
on public.site_settings for select
to authenticated
using ((select auth.uid()) is not null);

create policy "site_settings_update_admin"
on public.site_settings for update
to authenticated
using ((select private.is_site_admin()))
with check ((select private.is_site_admin()));

grant select, update on public.site_settings to authenticated;

-- 4. Admin RLS policies across existing public tables
create policy "profiles_admin_select_all"
on public.profiles for select
to authenticated
using ((select private.is_site_admin()));

create policy "profiles_admin_update_all"
on public.profiles for update
to authenticated
using ((select private.is_site_admin()))
with check ((select private.is_site_admin()));

create policy "circles_admin_select_all"
on public.circles for select
to authenticated
using ((select private.is_site_admin()));

create policy "circles_admin_update_all"
on public.circles for update
to authenticated
using ((select private.is_site_admin()))
with check ((select private.is_site_admin()));

create policy "circles_admin_delete_all"
on public.circles for delete
to authenticated
using ((select private.is_site_admin()));

create policy "circle_members_admin_select_all"
on public.circle_members for select
to authenticated
using ((select private.is_site_admin()));

create policy "circle_members_admin_delete_all"
on public.circle_members for delete
to authenticated
using ((select private.is_site_admin()));

create policy "prompt_library_admin_insert"
on public.prompt_library for insert
to authenticated
with check ((select private.is_site_admin()));

create policy "prompt_library_admin_update"
on public.prompt_library for update
to authenticated
using ((select private.is_site_admin()))
with check ((select private.is_site_admin()));

create policy "prompt_library_admin_delete"
on public.prompt_library for delete
to authenticated
using ((select private.is_site_admin()));

grant insert, update, delete on public.prompt_library to authenticated;

create policy "weekly_prompts_admin_select_all"
on public.weekly_prompts for select
to authenticated
using ((select private.is_site_admin()));

create policy "weekly_prompts_admin_insert_all"
on public.weekly_prompts for insert
to authenticated
with check ((select private.is_site_admin()));

create policy "weekly_prompts_admin_update_all"
on public.weekly_prompts for update
to authenticated
using ((select private.is_site_admin()))
with check ((select private.is_site_admin()));

create policy "weekly_prompts_admin_delete_all"
on public.weekly_prompts for delete
to authenticated
using ((select private.is_site_admin()));

create policy "prompt_responses_admin_select_all"
on public.prompt_responses for select
to authenticated
using ((select private.is_site_admin()));

create policy "prompt_responses_admin_delete_all"
on public.prompt_responses for delete
to authenticated
using ((select private.is_site_admin()));

create policy "daily_moments_admin_select_all"
on public.daily_moments for select
to authenticated
using ((select private.is_site_admin()));

create policy "daily_moments_admin_delete_all"
on public.daily_moments for delete
to authenticated
using ((select private.is_site_admin()));

create policy "comments_admin_select_all"
on public.comments for select
to authenticated
using ((select private.is_site_admin()));

create policy "comments_admin_delete_all"
on public.comments for delete
to authenticated
using ((select private.is_site_admin()));

create policy "reactions_admin_select_all"
on public.reactions for select
to authenticated
using ((select private.is_site_admin()));

create policy "reactions_admin_delete_all"
on public.reactions for delete
to authenticated
using ((select private.is_site_admin()));

-- 5. Admin RPC helpers (private SECURITY DEFINER + public SECURITY INVOKER wrappers)
create or replace function private.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_site_admin() then
    raise exception 'Admin access required';
  end if;

  return jsonb_build_object(
    'users_count', (select count(*) from auth.users),
    'circles_count', (select count(*) from public.circles),
    'prompts_count', (select count(*) from public.weekly_prompts),
    'library_count', (select count(*) from public.prompt_library),
    'responses_count', (select count(*) from public.prompt_responses),
    'moments_count', (select count(*) from public.daily_moments),
    'comments_count', (select count(*) from public.comments),
    'reactions_count', (select count(*) from public.reactions)
  );
end;
$$;

create or replace function private.admin_users_list()
returns table (
  id uuid,
  email text,
  display_name text,
  avatar_color text,
  current_status text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  is_admin boolean,
  admin_role text,
  circle_count bigint,
  response_count bigint,
  moment_count bigint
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
  select
    u.id,
    u.email::text,
    coalesce(p.display_name, split_part(coalesce(u.email::text, 'Friend'), '@', 1)) as display_name,
    coalesce(p.avatar_color, 'amber') as avatar_color,
    coalesce(p.current_status, '') as current_status,
    u.created_at,
    u.last_sign_in_at,
    (sa.user_id is not null) as is_admin,
    sa.role as admin_role,
    (select count(*) from public.circle_members cm where cm.user_id = u.id) as circle_count,
    (select count(*) from public.prompt_responses pr where pr.user_id = u.id) as response_count,
    (select count(*) from public.daily_moments dm where dm.user_id = u.id) as moment_count
  from auth.users u
  left join public.profiles p on p.id = u.id
  left join private.site_admins sa on sa.user_id = u.id
  order by u.created_at desc;
end;
$$;

create or replace function private.admin_toggle_admin(p_user_id uuid, p_make_admin boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target_role text;
begin
  if not private.is_site_admin() then
    raise exception 'Admin access required';
  end if;

  if p_make_admin then
    insert into private.site_admins (user_id, role)
    values (p_user_id, 'admin')
    on conflict (user_id) do nothing;
  else
    select role into v_target_role from private.site_admins where user_id = p_user_id;
    if v_target_role = 'owner' then
      raise exception 'Cannot remove the site owner';
    end if;
    delete from private.site_admins where user_id = p_user_id;
  end if;
end;
$$;

revoke all on function private.admin_dashboard_stats() from public, anon;
revoke all on function private.admin_users_list() from public, anon;
revoke all on function private.admin_toggle_admin(uuid, boolean) from public, anon;

grant execute on function private.admin_dashboard_stats() to authenticated;
grant execute on function private.admin_users_list() to authenticated;
grant execute on function private.admin_toggle_admin(uuid, boolean) to authenticated;

create or replace function public.admin_get_dashboard_stats()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select private.admin_dashboard_stats();
$$;

create or replace function public.admin_list_users()
returns table (
  id uuid,
  email text,
  display_name text,
  avatar_color text,
  current_status text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  is_admin boolean,
  admin_role text,
  circle_count bigint,
  response_count bigint,
  moment_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.admin_users_list();
$$;

create or replace function public.admin_set_user_admin(p_user_id uuid, p_is_admin boolean)
returns void
language sql
volatile
security invoker
set search_path = ''
as $$
  select private.admin_toggle_admin(p_user_id, p_is_admin);
$$;

revoke execute on function public.admin_get_dashboard_stats() from public, anon;
revoke execute on function public.admin_list_users() from public, anon;
revoke execute on function public.admin_set_user_admin(uuid, boolean) from public, anon;

grant execute on function public.admin_get_dashboard_stats() to authenticated;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_set_user_admin(uuid, boolean) to authenticated;
