-- Final personnel and disciplinary workflow integrity constraints.

drop policy if exists "Senior members issue disciplinary actions" on public.family_disciplinary_actions;
create policy "Senior members issue disciplinary actions"
on public.family_disciplinary_actions for insert to authenticated
with check (
  issued_by=(select auth.uid()) and status='Действует' and expires_at is null
  and removed_by is null and removed_at is null
  and coalesce(removed_by_nickname,'')='' and coalesce(removal_reason,'')=''
  and ((sanction_type='Штраф' and amount is not null and amount>0)
    or (sanction_type<>'Штраф' and amount is null))
  and (target_user_id is null or exists(
    select 1 from public.member_roster target
    where target.user_id=family_disciplinary_actions.target_user_id
      and lower(target.nickname)=lower(family_disciplinary_actions.target_nickname)
  ))
  and (
    exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
    or exists(select 1 from public.applications ap where ap.user_id=(select auth.uid())
      and ap.status='Одобрена'
      and nullif(regexp_replace(coalesce(ap.game_rank,''),'[^0-9.]','','g'),'') is not null
      and nullif(regexp_replace(coalesce(ap.game_rank,''),'[^0-9.]','','g'),'')::numeric>=7)
  )
);

drop policy if exists "Senior leaders remove disciplinary actions" on public.family_disciplinary_actions;
create policy "Senior leaders remove disciplinary actions"
on public.family_disciplinary_actions for update to authenticated
using (
  status='Действует'
  and (exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
    or exists(select 1 from public.applications ap where ap.user_id=(select auth.uid())
      and ap.status='Одобрена'
      and nullif(regexp_replace(coalesce(ap.game_rank,''),'[^0-9.]','','g'),'') is not null
      and nullif(regexp_replace(coalesce(ap.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9))
)
with check (
  status in ('Снято','Исполнено')
  and removed_by=(select auth.uid()) and removed_at is not null
  and length(btrim(coalesce(removal_reason,'')))>=5
  and length(btrim(coalesce(removed_by_nickname,'')))>=2
  and (exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
    or exists(select 1 from public.applications ap where ap.user_id=(select auth.uid())
      and ap.status='Одобрена'
      and nullif(regexp_replace(coalesce(ap.game_rank,''),'[^0-9.]','','g'),'') is not null
      and nullif(regexp_replace(coalesce(ap.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9))
);

drop policy if exists "Senior leaders review disciplinary appeals" on public.family_discipline_appeals;
create policy "Senior leaders review disciplinary appeals"
on public.family_discipline_appeals for update to authenticated
using (
  status='На рассмотрении'
  and (exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
    or exists(select 1 from public.applications ap where ap.user_id=(select auth.uid())
      and ap.status='Одобрена'
      and nullif(regexp_replace(coalesce(ap.game_rank,''),'[^0-9.]','','g'),'') is not null
      and nullif(regexp_replace(coalesce(ap.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9))
)
with check (
  status in ('Удовлетворена','Отклонена')
  and reviewed_by=(select auth.uid()) and reviewed_at is not null
  and (exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
    or exists(select 1 from public.applications ap where ap.user_id=(select auth.uid())
      and ap.status='Одобрена'
      and nullif(regexp_replace(coalesce(ap.game_rank,''),'[^0-9.]','','g'),'') is not null
      and nullif(regexp_replace(coalesce(ap.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9))
);

drop policy if exists "Family admins can create personnel events" on public.family_personnel_events;
create policy "Family admins can create personnel events"
on public.family_personnel_events for insert to authenticated
with check (
  created_by=(select auth.uid())
  and exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
  and (target_user_id is null or exists(
    select 1 from public.member_roster target
    where target.user_id=family_personnel_events.target_user_id
      and lower(target.nickname)=lower(family_personnel_events.target_nickname)
  ))
);
