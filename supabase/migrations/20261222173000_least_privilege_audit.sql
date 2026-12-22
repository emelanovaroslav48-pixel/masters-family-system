-- Additional least-privilege hardening from the 2026-12-22 full audit.
-- Applied directly to the live Supabase project; this file records the same changes.

-- Remove broad default Data API grants from anonymous callers.
revoke all privileges on all tables in schema public from anon;
grant select on table public.applications, public.rank_requests to anon;
revoke truncate, references, trigger on all tables in schema public from anon;

-- RLS does not protect TRUNCATE. Remove destructive table privileges from signed-in clients.
revoke delete, truncate, references, trigger on all tables in schema public from authenticated;

-- Prevent future tables from inheriting broad anon privileges and destructive authenticated privileges.
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke delete, truncate, references, trigger on tables from authenticated;

-- Personnel events are an append-only audit trail.
revoke update, delete on table public.family_personnel_events from authenticated;

-- A member may only mark their own notifications as read.
revoke update on table public.notifications from authenticated;
grant update (is_read) on table public.notifications to authenticated;

-- Appeals can only be created as pending by the sanctioned member.
drop policy if exists "Members submit own disciplinary appeals" on public.family_discipline_appeals;
create policy "Members submit own disciplinary appeals"
on public.family_discipline_appeals
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'На рассмотрении'
  and reviewed_by is null
  and reviewed_at is null
  and exists (
    select 1 from public.family_disciplinary_actions a
    where a.id = family_discipline_appeals.sanction_id
      and a.target_user_id = (select auth.uid())
      and a.status = 'Действует'
  )
);

-- New sanctions must start active and cannot include forged removal metadata.
drop policy if exists "Senior members issue disciplinary actions" on public.family_disciplinary_actions;
create policy "Senior members issue disciplinary actions"
on public.family_disciplinary_actions
for insert to authenticated
with check (
  issued_by = (select auth.uid())
  and status = 'Действует'
  and removed_by is null
  and removed_at is null
  and coalesce(removed_by_nickname,'') = ''
  and coalesce(removal_reason,'') = ''
  and (target_user_id is null or exists (
    select 1 from public.applications target
    where target.user_id = family_disciplinary_actions.target_user_id
      and target.status = 'Одобрена'
  ))
  and (
    exists (select 1 from public.family_admins fa where fa.user_id = (select auth.uid()))
    or exists (
      select 1 from public.applications ap
      where ap.user_id = (select auth.uid())
        and ap.status = 'Одобрена'
        and nullif(regexp_replace(coalesce(ap.game_rank,''),'[^0-9.]','','g'),'') is not null
        and nullif(regexp_replace(coalesce(ap.game_rank,''),'[^0-9.]','','g'),'')::numeric >= 7
    )
  )
);

-- Appeal reviewers can update only decision metadata, not the appeal identity or message.
revoke update on table public.family_discipline_appeals from authenticated;
grant update (status, review_note, reviewed_by, reviewed_at)
on table public.family_discipline_appeals to authenticated;

-- Privileged routines use an empty search_path; referenced objects are schema-qualified.
alter function public.review_senior_point_shop_order(uuid,boolean,text,text) set search_path = '';
alter function public.award_points_for_approved_weekly_report() set search_path = '';
alter function public.enforce_senior_award_limit() set search_path = '';
