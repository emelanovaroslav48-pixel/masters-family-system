-- Gate all portal content behind an approved membership application.
-- The initial site_content row is seeded separately from the previously published data file.
create table if not exists public.site_content (
  id boolean primary key default true check (id = true),
  content jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
revoke all on table public.site_content from anon, authenticated;
grant select on table public.site_content to authenticated;
drop policy if exists "Approved members read site content" on public.site_content;
create policy "Approved members read site content" on public.site_content
  for select to authenticated
  using (
    exists (select 1 from public.applications a where a.user_id = (select auth.uid()) and a.status = 'Одобрена')
    or exists (select 1 from public.family_admins fa where fa.user_id = (select auth.uid()))
  );

revoke select on table public.family_announcements from anon;
drop policy if exists "Anyone can read family announcements" on public.family_announcements;
create policy "Approved members read family announcements" on public.family_announcements
  for select to authenticated
  using (
    exists (select 1 from public.applications a where a.user_id = (select auth.uid()) and a.status = 'Одобрена')
    or exists (select 1 from public.family_admins fa where fa.user_id = (select auth.uid()))
  );

revoke select on table public.family_documents from anon;
drop policy if exists "Family documents are visible to everyone" on public.family_documents;
create policy "Approved members read family documents" on public.family_documents
  for select to authenticated
  using (
    exists (select 1 from public.applications a where a.user_id = (select auth.uid()) and a.status = 'Одобрена')
    or exists (select 1 from public.family_admins fa where fa.user_id = (select auth.uid()))
  );

revoke select on table public.family_events from anon;
drop policy if exists "Anyone can read published family events" on public.family_events;
create policy "Approved members read family events" on public.family_events
  for select to authenticated
  using (
    exists (select 1 from public.applications a where a.user_id = (select auth.uid()) and a.status = 'Одобрена')
    or exists (select 1 from public.family_admins fa where fa.user_id = (select auth.uid()))
  );

drop policy if exists "Public can read approved member roster" on public.member_roster;
create policy "Approved members read approved member roster" on public.member_roster
  for select to authenticated
  using (
    exists (select 1 from public.applications a where a.user_id = (select auth.uid()) and a.status = 'Одобрена')
    or exists (select 1 from public.family_admins fa where fa.user_id = (select auth.uid()))
  );
