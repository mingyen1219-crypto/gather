-- Per-user Pin feature for Circle cards on Home Overview & sidebar

-- 1. Add is_pinned boolean column (default false) to public.circle_members
alter table public.circle_members
  add column if not exists is_pinned boolean not null default false;

-- 2. Column-level UPDATE grant & strict self-only RLS policy
grant update (is_pinned) on public.circle_members to authenticated;

drop policy if exists "circle_members_update_own_order" on public.circle_members;
create policy "circle_members_update_own_order"
on public.circle_members for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

-- 3. Scoped RPC to toggle is_pinned strictly for the current user's membership
create or replace function private.update_my_circle_pinned(
  p_circle_id bigint,
  p_is_pinned boolean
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
  set is_pinned = coalesce(p_is_pinned, false)
  where user_id = v_uid
    and circle_id = p_circle_id;
end;
$$;

revoke all on function private.update_my_circle_pinned(bigint, boolean) from public, anon;
grant execute on function private.update_my_circle_pinned(bigint, boolean) to authenticated;

create or replace function public.set_circle_pinned(
  p_circle_id bigint,
  p_is_pinned boolean
)
returns void
language sql
volatile
security invoker
set search_path = ''
as $$
  select private.update_my_circle_pinned(p_circle_id, p_is_pinned);
$$;

revoke all on function public.set_circle_pinned(bigint, boolean) from public, anon;
grant execute on function public.set_circle_pinned(bigint, boolean) to authenticated;
