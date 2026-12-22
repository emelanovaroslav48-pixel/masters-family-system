-- Merge overlapping policies and preserve all legitimate event notifications.

drop policy if exists "Members and admins read permitted profiles" on public.member_profiles;
drop policy if exists "Members can read own profile" on public.member_profiles;
drop policy if exists "Family admins can read all member profiles" on public.member_profiles;
create policy "Members and admins read permitted profiles"
on public.member_profiles for select to authenticated
using (user_id=(select auth.uid()) or exists(
  select 1 from public.family_admins fa where fa.user_id=(select auth.uid())
));

drop policy if exists "Members and admins update permitted profiles" on public.member_profiles;
drop policy if exists "Members can update own profile" on public.member_profiles;
drop policy if exists "Family admins can update member profiles" on public.member_profiles;
create policy "Members and admins update permitted profiles"
on public.member_profiles for update to authenticated
using (user_id=(select auth.uid()) or exists(
  select 1 from public.family_admins fa where fa.user_id=(select auth.uid())
))
with check (user_id=(select auth.uid()) or exists(
  select 1 from public.family_admins fa where fa.user_id=(select auth.uid())
));

drop policy if exists "Admins insert notifications" on public.notifications;
drop policy if exists "Senior discipline events can notify target" on public.notifications;
drop policy if exists "Authorized family events insert notifications" on public.notifications;
create policy "Authorized family events insert notifications"
on public.notifications for insert to authenticated
with check (
  exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
  or exists(select 1 from public.family_disciplinary_actions a
    where a.issued_by=(select auth.uid()) and a.target_user_id=notifications.user_id
      and a.issued_at>now()-interval '5 minutes')
  or exists(select 1 from public.family_disciplinary_actions a
    where a.removed_by=(select auth.uid()) and a.target_user_id=notifications.user_id
      and a.removed_at>now()-interval '5 minutes')
  or exists(select 1 from public.family_discipline_appeals p
    where p.reviewed_by=(select auth.uid()) and p.user_id=notifications.user_id
      and p.reviewed_at>now()-interval '5 minutes')
  or exists(select 1 from public.senior_weekly_reports r
    where r.reviewer_id=(select auth.uid()) and r.user_id=notifications.user_id
      and r.reviewed_at>now()-interval '5 minutes')
  or exists(select 1 from public.council_meetings m
    where m.called_by=(select auth.uid()) and m.created_at>now()-interval '5 minutes'
      and notifications.user_id=any(m.participant_ids))
  or exists(select 1 from public.council_guest_requests g
    where g.invited_by=(select auth.uid()) and g.guest_user_id=notifications.user_id
      and g.created_at>now()-interval '5 minutes')
  or exists(select 1 from public.council_guest_approvals ca
    join public.council_guest_requests g on g.id=ca.request_id
    where ca.council_user_id=(select auth.uid()) and ca.decision='approve'
      and ca.created_at>now()-interval '5 minutes'
      and g.status='approved' and g.guest_user_id=notifications.user_id)
);

drop policy if exists "Family admins can record direct rank decisions" on public.rank_requests;
drop policy if exists "Members can submit their own rank requests" on public.rank_requests;
drop policy if exists "Members submit requests and admins record decisions" on public.rank_requests;
create policy "Members submit requests and admins record decisions"
on public.rank_requests for insert to authenticated
with check (
  (user_id=(select auth.uid()) and status='На рассмотрении' and reviewed_at is null and reviewed_by is null)
  or
  (exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
    and status='Одобрена' and reviewed_by=(select auth.uid()) and reviewed_at is not null)
);

revoke select on public.member_roster from anon;
grant select(id,nickname,game_rank,created_at,status) on public.member_roster to anon;
