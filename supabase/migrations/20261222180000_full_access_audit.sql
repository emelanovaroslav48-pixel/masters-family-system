-- Full access audit hardening, 2026-12-22.
-- Records the live SQL changes applied directly to Supabase.

-- Future functions created by postgres are not executable by public API roles by default.
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon;

-- Safe public projection of approved family members; invoker permissions and RLS apply.
create or replace view public.approved_member_roster
with (security_barrier=true,security_invoker=true) as
select id,user_id,nickname,game_rank,created_at,status
from public.applications where status='Одобрена';
grant select on public.approved_member_roster to anon,authenticated;

-- Public visitors may see only roster columns, never Telegram or application text.
revoke select on public.applications from anon;
grant select (id,user_id,nickname,game_rank,created_at,status)
on public.applications to anon;
grant insert on public.applications to anon;
drop policy if exists "Anonymous visitors can read approved member roster" on public.applications;
create policy "Anonymous visitors can read approved member roster"
on public.applications for select to anon using (status='Одобрена');

-- Signed-in approved members and admins retain the existing roster/admin workflow.
drop policy if exists "Approved members and family admins can read applications" on public.applications;
create policy "Approved members and family admins can read applications"
on public.applications for select to authenticated
using (status='Одобрена' or exists (
  select 1 from public.family_admins a where a.user_id=(select auth.uid())
));

-- Rank requests are private to the applicant and family administrators.
revoke select on public.rank_requests from anon;
drop policy if exists "Public can view approved rank history or own requests" on public.rank_requests;
create policy "Members read own rank requests or admins read all"
on public.rank_requests for select to authenticated
using (
  user_id=(select auth.uid())
  or exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
);

-- Council records are available only to approved family members and family admins.
drop policy if exists "Authenticated can view council meetings" on public.council_meetings;
create policy "Approved members view council meetings" on public.council_meetings
for select to authenticated using (
 exists(select 1 from public.applications a where a.user_id=(select auth.uid()) and a.status='Одобрена')
 or exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
);
drop policy if exists "Authenticated can view council votes" on public.council_votes;
create policy "Approved members view council votes" on public.council_votes
for select to authenticated using (
 exists(select 1 from public.applications a where a.user_id=(select auth.uid()) and a.status='Одобрена')
 or exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
);
drop policy if exists "Authenticated view council guest requests" on public.council_guest_requests;
create policy "Approved members view council guest requests" on public.council_guest_requests
for select to authenticated using (
 exists(select 1 from public.applications a where a.user_id=(select auth.uid()) and a.status='Одобрена')
 or exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
);
drop policy if exists "Authenticated view guest approvals" on public.council_guest_approvals;
create policy "Approved members view guest approvals" on public.council_guest_approvals
for select to authenticated using (
 exists(select 1 from public.applications a where a.user_id=(select auth.uid()) and a.status='Одобрена')
 or exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
);
drop policy if exists "Authenticated view council attendance" on public.council_attendance;
create policy "Approved members view council attendance" on public.council_attendance
for select to authenticated using (
 exists(select 1 from public.applications a where a.user_id=(select auth.uid()) and a.status='Одобрена')
 or exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
);

-- Clients can update only response fields, not meeting, attendee, guest or vote identity.
revoke update on public.council_attendance from authenticated;
grant update(status,responded_at) on public.council_attendance to authenticated;
revoke update on public.council_votes from authenticated;
grant update(vote) on public.council_votes to authenticated;
revoke update on public.council_guest_requests from authenticated;
grant update(status,responded_at) on public.council_guest_requests to authenticated;
revoke update on public.council_guest_approvals from authenticated;
grant update(decision) on public.council_guest_approvals to authenticated;
revoke update on public.council_meetings from authenticated;
grant update(status,minutes,decision,decision_requires_approval,approval_status,approval_note,updated_at)
on public.council_meetings to authenticated;
revoke update on public.senior_staff_meetings from authenticated;
grant update(status,decision,updated_at) on public.senior_staff_meetings to authenticated;

-- Voters may change a vote only while still eligible for that meeting and agenda item.
drop policy if exists "Voters can change own vote while voting" on public.council_votes;
create policy "Eligible voters can change own vote while voting"
on public.council_votes for update to authenticated
using (
  user_id=(select auth.uid())
  and exists(select 1 from public.council_meetings m where m.id=council_votes.meeting_id and m.status='voting')
  and exists(select 1 from public.council_attendance ca where ca.meeting_id=council_votes.meeting_id and ca.user_id=(select auth.uid()) and ca.status='accepted')
  and (
    exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
    or exists(select 1 from public.applications a where a.user_id=(select auth.uid()) and a.status='Одобрена' and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9)
    or exists(select 1 from public.council_guest_requests g where g.meeting_id=council_votes.meeting_id and g.agenda_item_id=council_votes.agenda_item_id and g.guest_user_id=(select auth.uid()) and g.status='approved')
  )
)
with check (
  user_id=(select auth.uid())
  and exists(select 1 from public.council_meetings m where m.id=council_votes.meeting_id and m.status='voting')
  and exists(select 1 from public.council_attendance ca where ca.meeting_id=council_votes.meeting_id and ca.user_id=(select auth.uid()) and ca.status='accepted')
  and (
    exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
    or exists(select 1 from public.applications a where a.user_id=(select auth.uid()) and a.status='Одобрена' and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9)
    or exists(select 1 from public.council_guest_requests g where g.meeting_id=council_votes.meeting_id and g.agenda_item_id=council_votes.agenda_item_id and g.guest_user_id=(select auth.uid()) and g.status='approved')
  )
);

-- Reports can be submitted any day during the current Moscow Monday-Sunday week,
-- but users cannot choose another period or pre-fill reviewer results.
drop policy if exists "senior reports submit eligible test mode" on public.senior_weekly_reports;
create policy "senior reports submit eligible test mode" on public.senior_weekly_reports
for insert to authenticated with check (
  user_id=(select auth.uid()) and status='pending' and awarded_points is null
  and reviewer_id is null and reviewer_nickname is null and reviewed_at is null
  and coalesce(reviewer_note,'')=''
  and week_start=((now() at time zone 'Europe/Moscow')::date
    - (extract(isodow from (now() at time zone 'Europe/Moscow'))::integer - 1))
  and week_end=week_start+6
  and exists (
    select 1 from public.applications a
    where a.user_id=(select auth.uid()) and a.status='Одобрена'
      and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric in (7,8,9)
      and a.nickname=senior_weekly_reports.nickname
      and a.game_rank=senior_weekly_reports.game_rank
      and a.nickname<>'Ник Мастер'
  )
);

-- Shop requests cannot carry fabricated reviewer decisions.
drop policy if exists "senior shop insert own" on public.senior_point_shop_orders;
create policy "senior shop insert own" on public.senior_point_shop_orders
for insert to authenticated with check (
  user_id=(select auth.uid()) and status='pending'
  and reviewer_id is null and reviewer_nickname is null and reviewed_at is null
  and coalesce(reviewer_note,'')=''
  and item_type in ('premium','award')
  and (
    (item_type='premium' and amount_virts>0 and amount_virts<=50000000 and amount_virts=points_cost*500000)
    or (item_type='award' and points_cost=10 and amount_virts=0)
  )
  and exists (
    select 1 from public.applications a
    where a.user_id=(select auth.uid()) and a.status='Одобрена'
      and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric in (7,8,9)
  )
  and exists (
    select 1 from public.senior_weekly_reports r
    where r.id=senior_point_shop_orders.report_id and r.user_id=(select auth.uid())
      and r.status='approved' and r.week_start=senior_point_shop_orders.week_start
      and lower(r.nickname)=lower(senior_point_shop_orders.nickname)
      and (now() at time zone 'Europe/Moscow')::date<=r.week_end+7
  )
);

-- Awards and premiums must enter their active queues in their initial state.
drop policy if exists "senior 9.5 issue awards" on public.senior_distinction_awards;
create policy "senior 9.5 issue awards" on public.senior_distinction_awards
for insert to authenticated with check (
  issued_by=(select auth.uid()) and status='Выдана'
  and completed_by is null and completed_at is null and removed_by is null and removed_at is null
  and coalesce(completed_by_nickname,'')='' and coalesce(removed_by_nickname,'')=''
  and coalesce(execution_note,'')='' and coalesce(removal_reason,'')=''
  and exists(select 1 from public.applications a where a.user_id=(select auth.uid())
    and a.status='Одобрена'
    and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5)
);
drop policy if exists "senior 9.5 create premium tasks" on public.senior_premium_tasks;
create policy "senior 9.5 create premium tasks" on public.senior_premium_tasks
for insert to authenticated with check (
  created_by=(select auth.uid()) and status='Ожидает выплаты'
  and completed_by is null and completed_at is null and cancelled_by is null and cancelled_at is null
  and coalesce(completed_by_nickname,'')='' and coalesce(cancelled_by_nickname,'')=''
  and coalesce(execution_note,'')='' and coalesce(cancellation_reason,'')=''
  and exists(select 1 from public.applications a where a.user_id=(select auth.uid())
    and a.status='Одобрена'
    and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5)
);

-- New senior-staff meetings must start as planned.
drop policy if exists "senior_staff_meetings_insert_rank7" on public.senior_staff_meetings;
create policy "senior_staff_meetings_insert_rank7" on public.senior_staff_meetings
for insert to authenticated with check (
  called_by=(select auth.uid()) and status='planned' and decision is null
  and exists(select 1 from public.applications a where a.user_id=(select auth.uid())
    and a.status='Одобрена'
    and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=7)
);
