-- Council guest voting is limited to accepted guests and unanimous approval by attending Council voters.
drop policy if exists "Guest responds or council leadership updates requests" on public.council_guest_requests;
create policy "Guest responds or council leadership updates requests"
on public.council_guest_requests for update to authenticated
using (
  (guest_user_id=(select auth.uid()) and status='invited')
  or (status='accepted' and (
    exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
    or exists(select 1 from public.applications a where a.user_id=(select auth.uid())
      and a.status='Одобрена'
      and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'') is not null
      and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9)
  ))
)
with check (
  (guest_user_id=(select auth.uid()) and status in ('accepted','declined') and responded_at is not null)
  or (
    status in ('approved','rejected') and responded_at is not null
    and (exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
      or exists(select 1 from public.applications a where a.user_id=(select auth.uid())
        and a.status='Одобрена'
        and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'') is not null
        and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9))
    and (
      (status='rejected' and exists(
        select 1 from public.council_guest_approvals ga
        join public.council_attendance ca on ca.meeting_id=council_guest_requests.meeting_id and ca.user_id=ga.council_user_id
        join public.member_roster mr on mr.user_id=ga.council_user_id
        where ga.request_id=council_guest_requests.id and ga.decision='reject'
          and ca.status='accepted'
          and nullif(regexp_replace(coalesce(mr.game_rank,''),'[^0-9.]','','g'),'') is not null
          and nullif(regexp_replace(coalesce(mr.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9
      ))
      or
      (status='approved' and exists(
        select 1 from public.council_meetings m
        where m.id=council_guest_requests.meeting_id
          and (select count(*) from public.council_attendance ca
            join public.member_roster mr on mr.user_id=ca.user_id
            where ca.meeting_id=m.id and ca.status='accepted'
              and ca.user_id=any(m.participant_ids)
              and nullif(regexp_replace(coalesce(mr.game_rank,''),'[^0-9.]','','g'),'') is not null
              and nullif(regexp_replace(coalesce(mr.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9)>0
          and (select count(*) from public.council_guest_approvals ga
            join public.council_attendance ca on ca.meeting_id=m.id and ca.user_id=ga.council_user_id
            join public.member_roster mr on mr.user_id=ga.council_user_id
            where ga.request_id=council_guest_requests.id and ga.decision='approve'
              and ca.status='accepted' and ga.council_user_id=any(m.participant_ids)
              and nullif(regexp_replace(coalesce(mr.game_rank,''),'[^0-9.]','','g'),'') is not null
              and nullif(regexp_replace(coalesce(mr.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9
          )=(select count(*) from public.council_attendance ca
            join public.member_roster mr on mr.user_id=ca.user_id
            where ca.meeting_id=m.id and ca.status='accepted'
              and ca.user_id=any(m.participant_ids)
              and nullif(regexp_replace(coalesce(mr.game_rank,''),'[^0-9.]','','g'),'') is not null
              and nullif(regexp_replace(coalesce(mr.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9)
      ))
    )
  )
);

drop policy if exists "Council members update guest approvals" on public.council_guest_approvals;
create policy "Council members update guest approvals"
on public.council_guest_approvals for update to authenticated
using (
  council_user_id=(select auth.uid())
  and exists(select 1 from public.council_guest_requests g
    join public.council_attendance ca on ca.meeting_id=g.meeting_id
    where g.id=council_guest_approvals.request_id and g.status='accepted'
      and ca.user_id=(select auth.uid()) and ca.status='accepted')
  and exists(select 1 from public.applications a where a.user_id=(select auth.uid())
    and a.status='Одобрена'
    and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9)
)
with check (
  council_user_id=(select auth.uid()) and decision in ('approve','reject')
  and exists(select 1 from public.council_guest_requests g
    join public.council_attendance ca on ca.meeting_id=g.meeting_id
    where g.id=council_guest_approvals.request_id and g.status='accepted'
      and ca.user_id=(select auth.uid()) and ca.status='accepted')
  and exists(select 1 from public.applications a where a.user_id=(select auth.uid())
    and a.status='Одобрена'
    and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9)
);
