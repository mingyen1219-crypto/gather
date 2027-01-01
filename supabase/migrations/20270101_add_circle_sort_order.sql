-- Per-user drag-and-drop Circle card ordering (Google Classroom style)

-- 1. Add nullable sort_order column to public.circle_members
alter table public.circle_members
  add column if not exists sort_order integer;

-- 2. Column-level UPDATE grant & strict self-only RLS policy
-- (Users can ONLY update their own sort_order, never their role or anyone else's row)
grant update (sort_order) on public.circle_members to authenticated;

drop policy if exists "circle_members_update_own_order" on public.circle_members;
create policy "circle_members_update_own_order"
on public.circle_members for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

-- 3. Atomic RPC to save a user's full circle order in one call
create or replace function private.update_my_circle_order(p_circle_ids bigint[])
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

  update public.circle_members cm
  set sort_order = ord.pos::integer
  from unnest(p_circle_ids) with ordinality as ord(circle_id, pos)
  where cm.user_id = v_uid
    and cm.circle_id = ord.circle_id;
end;
$$;

revoke all on function private.update_my_circle_order(bigint[]) from public, anon;
grant execute on function private.update_my_circle_order(bigint[]) to authenticated;

create or replace function public.save_circle_sort_order(p_circle_ids bigint[])
returns void
language sql
volatile
security invoker
set search_path = ''
as $$
  select private.update_my_circle_order(p_circle_ids);
$$;

revoke all on function public.save_circle_sort_order(bigint[]) from public, anon;
grant execute on function public.save_circle_sort_order(bigint[]) to authenticated;
