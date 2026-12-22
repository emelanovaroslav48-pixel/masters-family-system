-- Validate target identity and final-state metadata in senior awards, premiums and sectors.

drop policy if exists "senior 9.5 issue awards" on public.senior_distinction_awards;
create policy "senior 9.5 issue awards" on public.senior_distinction_awards
for insert to authenticated with check (
  issued_by=(select auth.uid()) and status='Выдана'
  and completed_by is null and completed_at is null and removed_by is null and removed_at is null
  and coalesce(completed_by_nickname,'')='' and coalesce(removed_by_nickname,'')=''
  and coalesce(execution_note,'')='' and coalesce(removal_reason,'')=''
  and (target_user_id is null or exists(select 1 from public.member_roster mr
    where mr.user_id=senior_distinction_awards.target_user_id
      and lower(mr.nickname)=lower(senior_distinction_awards.target_nickname)))
  and exists(select 1 from public.applications a where a.user_id=(select auth.uid())
    and a.status='Одобрена'
    and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5)
);

drop policy if exists "senior 9.5 update award status" on public.senior_distinction_awards;
create policy "senior 9.5 update award status" on public.senior_distinction_awards
for update to authenticated
using (status in ('Выдана','Ожидает исполнения') and exists(
  select 1 from public.applications a where a.user_id=(select auth.uid()) and a.status='Одобрена'
    and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5
))
with check (
  (status='Снята' and removed_by=(select auth.uid()) and removed_at is not null
    and length(btrim(coalesce(removal_reason,'')))>=5 and length(btrim(coalesce(removed_by_nickname,'')))>=2)
  or
  (status='Исполнена' and completed_by=(select auth.uid()) and completed_at is not null
    and length(btrim(coalesce(completed_by_nickname,'')))>=2)
);

drop policy if exists "senior 9.5 create premium tasks" on public.senior_premium_tasks;
create policy "senior 9.5 create premium tasks" on public.senior_premium_tasks
for insert to authenticated with check (
  created_by=(select auth.uid()) and status='Ожидает выплаты'
  and completed_by is null and completed_at is null and cancelled_by is null and cancelled_at is null
  and coalesce(completed_by_nickname,'')='' and coalesce(cancelled_by_nickname,'')=''
  and coalesce(execution_note,'')='' and coalesce(cancellation_reason,'')=''
  and (target_user_id is null or exists(select 1 from public.member_roster mr
    where mr.user_id=senior_premium_tasks.target_user_id
      and lower(mr.nickname)=lower(senior_premium_tasks.target_nickname)))
  and exists(select 1 from public.applications a where a.user_id=(select auth.uid())
    and a.status='Одобрена'
    and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5)
);

drop policy if exists "senior 9.5 update premium tasks" on public.senior_premium_tasks;
create policy "senior 9.5 update premium tasks" on public.senior_premium_tasks
for update to authenticated
using (status='Ожидает выплаты' and exists(
  select 1 from public.applications a where a.user_id=(select auth.uid()) and a.status='Одобрена'
    and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5
))
with check (
  (status='Выплачена' and completed_by=(select auth.uid()) and completed_at is not null
    and length(btrim(coalesce(completed_by_nickname,'')))>=2)
  or
  (status='Отменена' and cancelled_by=(select auth.uid()) and cancelled_at is not null
    and length(btrim(coalesce(cancellation_reason,'')))>=5
    and length(btrim(coalesce(cancelled_by_nickname,'')))>=2)
);

drop policy if exists "senior_sector_members_insert_management" on public.senior_sector_members;
create policy "senior_sector_members_insert_management" on public.senior_sector_members
for insert to authenticated with check (
  assigned_by=(select auth.uid())
  and exists(select 1 from public.member_roster mr
    where lower(mr.nickname)=lower(senior_sector_members.nickname)
      and (senior_sector_members.user_id is null or mr.user_id=senior_sector_members.user_id))
  and (exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
    or exists(select 1 from public.applications a where a.user_id=(select auth.uid())
      and a.status='Одобрена'
      and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5))
);

drop policy if exists "senior_sector_members_update_management" on public.senior_sector_members;
create policy "senior_sector_members_update_management" on public.senior_sector_members
for update to authenticated
using (status='active' and (exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
  or exists(select 1 from public.applications a where a.user_id=(select auth.uid()) and a.status='Одобрена'
    and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5)))
with check (
  status='released' and released_by=(select auth.uid()) and released_at is not null
  and length(btrim(coalesce(released_by_nickname,'')))>=2
  and length(btrim(coalesce(release_reason,'')))>=5
  and (exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
    or exists(select 1 from public.applications a where a.user_id=(select auth.uid()) and a.status='Одобрена'
      and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5))
);

drop policy if exists "senior_sectors_insert_management" on public.senior_sectors;
create policy "senior_sectors_insert_management" on public.senior_sectors
for insert to authenticated with check (
  created_by=(select auth.uid())
  and (lead_user_id is null or exists(select 1 from public.member_roster mr
    where mr.user_id=senior_sectors.lead_user_id and lower(mr.nickname)=lower(senior_sectors.lead_nickname)))
  and (exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
    or exists(select 1 from public.applications a where a.user_id=(select auth.uid()) and a.status='Одобрена'
      and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5))
);

drop policy if exists "senior_sectors_update_management" on public.senior_sectors;
create policy "senior_sectors_update_management" on public.senior_sectors
for update to authenticated
using (exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
  or exists(select 1 from public.applications a where a.user_id=(select auth.uid()) and a.status='Одобрена'
    and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5))
with check (
  (lead_user_id is null or exists(select 1 from public.member_roster mr
    where mr.user_id=senior_sectors.lead_user_id and lower(mr.nickname)=lower(senior_sectors.lead_nickname)))
  and (exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
    or exists(select 1 from public.applications a where a.user_id=(select auth.uid()) and a.status='Одобрена'
      and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5))
);
