-- Prevent authenticated but unapproved accounts from reading event and lottery data.
drop policy if exists "Authenticated members read event participants" on public.family_event_participants;
create policy "Approved members read event participants" on public.family_event_participants
  for select to authenticated
  using (
    exists (select 1 from public.applications a where a.user_id = (select auth.uid()) and a.status = 'Одобрена')
    or exists (select 1 from public.family_admins fa where fa.user_id = (select auth.uid()))
  );

drop policy if exists "Authenticated can view lotteries" on public.family_lotteries;
create policy "Approved members can view lotteries" on public.family_lotteries
  for select to authenticated
  using (
    exists (select 1 from public.applications a where a.user_id = (select auth.uid()) and a.status = 'Одобрена')
    or exists (select 1 from public.family_admins fa where fa.user_id = (select auth.uid()))
  );

drop policy if exists "Authenticated can view ticket list" on public.family_lottery_tickets;
create policy "Approved members can view lottery tickets" on public.family_lottery_tickets
  for select to authenticated
  using (
    exists (select 1 from public.applications a where a.user_id = (select auth.uid()) and a.status = 'Одобрена')
    or exists (select 1 from public.family_admins fa where fa.user_id = (select auth.uid()))
  );
