-- Craftsy: storage buckets and object policies.
-- Uploads go directly from the browser to Supabase Storage; the first folder
-- segment of every path must be the uploader's user id.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152,
    array['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  ('service-media', 'service-media', true, 5242880,
    array['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  ('portfolios', 'portfolios', true, 26214400,
    array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime']),
  ('order-files', 'order-files', false, 26214400,
    array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime', 'application/pdf', 'application/zip', 'application/x-zip-compressed'])
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Public media buckets: anyone can read; signed-in users manage their folder.
-- ---------------------------------------------------------------------------
drop policy if exists "craft_media_public_read" on storage.objects;
create policy "craft_media_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id in ('avatars', 'service-media', 'portfolios'));

drop policy if exists "craft_media_owner_insert" on storage.objects;
create policy "craft_media_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('avatars', 'service-media', 'portfolios')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "craft_media_owner_update" on storage.objects;
create policy "craft_media_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('avatars', 'service-media', 'portfolios')
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id in ('avatars', 'service-media', 'portfolios')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "craft_media_owner_delete" on storage.objects;
create policy "craft_media_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('avatars', 'service-media', 'portfolios')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- Private order files:
--   insert  — any signed-in user into their own folder (the server action
--             authorizes the order relationship before recording the row)
--   select  — order participants only, so signed downloads can be generated
--   delete  — uploader only
-- ---------------------------------------------------------------------------
drop policy if exists "order_files_owner_insert" on storage.objects;
create policy "order_files_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'order-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "order_files_participant_read" on storage.objects;
create policy "order_files_participant_read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'order-files'
    and exists (
      select 1
      from public.order_files f
      join public.orders o on o.id = f.order_id
      where f.storage_path = storage.objects.name
        and (
          o.customer_id = auth.uid()
          or exists (
            select 1 from public.creator_profiles cp
            where cp.id = o.creator_id and cp.user_id = auth.uid()
          )
        )
    )
  );

drop policy if exists "order_files_owner_delete" on storage.objects;
create policy "order_files_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'order-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
