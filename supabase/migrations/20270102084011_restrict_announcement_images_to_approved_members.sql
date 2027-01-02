begin;

update storage.buckets set public=false where id='family-announcements';

drop policy if exists "Public can view announcement images" on storage.objects;
create policy "Approved members can view announcement images"
on storage.objects for select to authenticated
using (
  bucket_id='family-announcements'
  and (
    exists (select 1 from public.applications a where a.user_id=(select auth.uid()) and a.status='Одобрена')
    or exists (select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
  )
);

commit;
