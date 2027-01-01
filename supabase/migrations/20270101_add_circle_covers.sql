-- Add custom cover photo support for circles

-- 1. Add nullable cover_image_url column to public.circles
alter table public.circles
  add column if not exists cover_image_url text;

-- 2. Create circle-covers storage bucket (public read URLs, 5MB limit, images only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'circle-covers',
  'circle-covers',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

-- 3. Storage RLS policies scoped to circle members & site admins
drop policy if exists "circle_covers_select_members" on storage.objects;
create policy "circle_covers_select_members"
on storage.objects for select
to authenticated
using (
  bucket_id = 'circle-covers'
  and (
    (select private.is_circle_member(private.safe_path_circle_id(objects.name)))
    or (select private.is_site_admin())
  )
);

drop policy if exists "circle_covers_insert_members" on storage.objects;
create policy "circle_covers_insert_members"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'circle-covers'
  and (
    (select private.is_circle_member(private.safe_path_circle_id(objects.name)))
    or (select private.is_site_admin())
  )
);

drop policy if exists "circle_covers_update_members" on storage.objects;
create policy "circle_covers_update_members"
on storage.objects for update
to authenticated
using (
  bucket_id = 'circle-covers'
  and (
    (select private.is_circle_member(private.safe_path_circle_id(objects.name)))
    or (select private.is_site_admin())
  )
)
with check (
  bucket_id = 'circle-covers'
  and (
    (select private.is_circle_member(private.safe_path_circle_id(objects.name)))
    or (select private.is_site_admin())
  )
);

drop policy if exists "circle_covers_delete_members" on storage.objects;
create policy "circle_covers_delete_members"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'circle-covers'
  and (
    (select private.is_circle_member(private.safe_path_circle_id(objects.name)))
    or (select private.is_site_admin())
  )
);

-- 4. Scoped RPC so circle members (and site admins) can update ONLY cover_image_url
create or replace function private.update_circle_cover_image(
  p_circle_id bigint,
  p_cover_image_url text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (private.is_circle_member(p_circle_id) or private.is_site_admin()) then
    raise exception 'Circle membership required to update cover photo';
  end if;

  if p_cover_image_url is not null and p_cover_image_url !~* '^https?://' then
    raise exception 'Cover image URL must be http or https';
  end if;

  update public.circles
  set cover_image_url = p_cover_image_url
  where id = p_circle_id;
end;
$$;

revoke all on function private.update_circle_cover_image(bigint, text) from public, anon;
grant execute on function private.update_circle_cover_image(bigint, text) to authenticated;

create or replace function public.set_circle_cover_image(
  p_circle_id bigint,
  p_cover_image_url text default null
)
returns void
language sql
volatile
security invoker
set search_path = ''
as $$
  select private.update_circle_cover_image(p_circle_id, p_cover_image_url);
$$;

revoke execute on function public.set_circle_cover_image(bigint, text) from public, anon;
grant execute on function public.set_circle_cover_image(bigint, text) to authenticated;
