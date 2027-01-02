-- Daily hashtags on public.profiles & per-user show_on_profile on public.circle_members

-- 1. Add hashtags text[] column to public.profiles (up to 5 lifestyle tags)
alter table public.profiles
  add column if not exists hashtags text[] not null default '{}'::text[];

-- 2. Add show_on_profile boolean column to public.circle_members (default true)
alter table public.circle_members
  add column if not exists show_on_profile boolean not null default true;

-- 3. Column-level UPDATE grant & strict self-only RLS policy
grant update (show_on_profile) on public.circle_members to authenticated;

drop policy if exists "circle_members_update_own_order" on public.circle_members;
create policy "circle_members_update_own_order"
on public.circle_members for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

-- 4. Scoped RPC so users can toggle show_on_profile strictly for their own membership
create or replace function private.update_my_circle_visibility(
  p_circle_id bigint,
  p_show boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  update public.circle_members
  set show_on_profile = coalesce(p_show, true)
  where user_id = v_uid
    and circle_id = p_circle_id;
end;
$$;

revoke all on function private.update_my_circle_visibility(bigint, boolean) from public, anon;
grant execute on function private.update_my_circle_visibility(bigint, boolean) to authenticated;

create or replace function public.set_circle_show_on_profile(
  p_circle_id bigint,
  p_show boolean
)
returns void
language sql
volatile
security invoker
set search_path = ''
as $$
  select private.update_my_circle_visibility(p_circle_id, p_show);
$$;

revoke all on function public.set_circle_show_on_profile(bigint, boolean) from public, anon;
grant execute on function public.set_circle_show_on_profile(bigint, boolean) to authenticated;
