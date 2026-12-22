-- Final client column-grant cleanup from the 2026-12-22 audit.

revoke update, delete on public.admin_action_logs from authenticated;
revoke insert, update, delete on public.family_admins from authenticated;

revoke update on public.senior_sectors from authenticated;
grant update(name,description,lead_user_id,lead_nickname,status,updated_at)
on public.senior_sectors to authenticated;
revoke update on public.senior_sector_members from authenticated;
grant update(status,released_by,released_by_nickname,released_at,release_reason)
on public.senior_sector_members to authenticated;

revoke update on public.member_profiles from authenticated;
grant update(nickname,telegram,game_rank,updated_at) on public.member_profiles to authenticated;

drop policy if exists "Members can read own applications" on public.applications;
drop policy if exists "Family admins read all applications" on public.applications;
drop policy if exists "Approved members and family admins can read applications" on public.applications;
create policy "Approved members and family admins can read applications"
on public.applications for select to authenticated
using (
  user_id=(select auth.uid())
  or status='Одобрена'
  or exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
);
