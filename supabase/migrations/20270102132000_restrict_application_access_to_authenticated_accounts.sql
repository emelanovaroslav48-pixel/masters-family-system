begin;

drop policy if exists "Applicants and authorized senior leaders read applications" on public.applications;
drop policy if exists "Family admins and deputy can update permitted application rank" on public.applications;
drop policy if exists "Visitors can submit unlinked applications" on public.applications;

create policy "Applicants and authorized senior leaders read applications"
on public.applications for select to authenticated
using (
  user_id=(select auth.uid())
  or exists (select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
  or public.current_member_rank()>=9.5
);

create policy "Family admins and deputy can update permitted application rank"
on public.applications for update to authenticated
using (
  exists (select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
  or public.current_member_rank()>=9.5
)
with check (
  exists (select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
  or public.current_member_rank()>=9.5
);

create policy "Authenticated users submit their own applications"
on public.applications for insert to authenticated
with check (
  user_id=(select auth.uid())
  and status='На рассмотрении'
  and reviewed_at is null
  and reviewed_by is null
  and decision_note=''
);

commit;
