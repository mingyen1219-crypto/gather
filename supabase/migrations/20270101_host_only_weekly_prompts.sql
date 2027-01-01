-- Restrict weekly_prompts INSERT and UPDATE to the Circle Host (creator/owner/host/admin)
-- Global site admins retain access via existing weekly_prompts_admin_* policies.

-- 1. Helper to check if current user is the host/creator/owner of a specific circle
create or replace function private.is_circle_host(p_circle_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.circles c
    where c.id = p_circle_id
      and c.created_by = (select auth.uid())
  )
  or exists (
    select 1 from public.circle_members cm
    where cm.circle_id = p_circle_id
      and cm.user_id = (select auth.uid())
      and cm.role in ('owner', 'host', 'admin')
  );
$$;

revoke all on function private.is_circle_host(bigint) from public, anon;
grant execute on function private.is_circle_host(bigint) to authenticated;

-- 2. Replace permissive member policies on public.weekly_prompts
drop policy if exists "weekly_prompts_insert_member" on public.weekly_prompts;
drop policy if exists "weekly_prompts_insert_host" on public.weekly_prompts;
create policy "weekly_prompts_insert_host"
on public.weekly_prompts for insert
to authenticated
with check (
  (select private.is_circle_host(weekly_prompts.circle_id))
  and created_by = (select auth.uid())
);

drop policy if exists "weekly_prompts_update_member" on public.weekly_prompts;
drop policy if exists "weekly_prompts_update_host" on public.weekly_prompts;
create policy "weekly_prompts_update_host"
on public.weekly_prompts for update
to authenticated
using (
  (select private.is_circle_host(weekly_prompts.circle_id))
)
with check (
  (select private.is_circle_host(weekly_prompts.circle_id))
);
