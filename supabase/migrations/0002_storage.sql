-- ============================================================================
-- Storage buckets for staff photos and the admin-managed gallery.
-- Both buckets are public-read (the marketing site displays these images to
-- anonymous visitors); writes are restricted to admin/owner, deletes to owner
-- — mirroring the RLS rules on the gallery_images / staff_photos tables.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('staff-photos', 'staff-photos', true, 15728640, array['image/jpeg', 'image/png', 'image/webp']),
  ('gallery', 'gallery', true, 15728640, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "public read staff-photos" on storage.objects for select
  using (bucket_id = 'staff-photos');

create policy "admin write staff-photos" on storage.objects for insert
  with check (bucket_id = 'staff-photos' and is_admin_or_owner());

create policy "admin update staff-photos" on storage.objects for update
  using (bucket_id = 'staff-photos' and is_admin_or_owner());

create policy "owner delete staff-photos" on storage.objects for delete
  using (bucket_id = 'staff-photos' and is_owner());

create policy "public read gallery" on storage.objects for select
  using (bucket_id = 'gallery');

create policy "admin write gallery" on storage.objects for insert
  with check (bucket_id = 'gallery' and is_admin_or_owner());

create policy "admin update gallery" on storage.objects for update
  using (bucket_id = 'gallery' and is_admin_or_owner());

create policy "owner delete gallery" on storage.objects for delete
  using (bucket_id = 'gallery' and is_owner());
