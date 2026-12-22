-- Database hardening performed during the 2026-12-22 audit.
-- Safe to apply to an already-updated database: indexes, policies and triggers are idempotent.

-- Atomic point award when a weekly report is approved.
drop index if exists public.senior_point_transactions_one_report_award;

create unique index if not exists senior_point_transactions_report_earned_uidx
  on public.senior_point_transactions(report_id)
  where transaction_type='earned' and report_id is not null;

create or replace function public.award_points_for_approved_weekly_report()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if old.status is distinct from 'approved' and new.status='approved' then
    if auth.uid() is null or new.reviewer_id is distinct from auth.uid() then
      raise exception 'Недопустимый автор начисления баллов';
    end if;
    if not exists (
      select 1 from public.applications a
      where a.user_id=auth.uid() and a.status='Одобрена'
        and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5
    ) then
      raise exception 'Недостаточно прав для начисления баллов';
    end if;
    insert into public.senior_point_transactions(
      user_id,nickname,week_start,transaction_type,category,points,details,report_id,created_by
    ) values (
      new.user_id,new.nickname,new.week_start,'earned','Одобренный недельный отчёт',
      coalesce(new.awarded_points,0),jsonb_build_object('claimed_points',new.claimed_points),
      new.id,auth.uid()
    );
  end if;
  return new;
end;
$$;

drop trigger if exists senior_report_award_points on public.senior_weekly_reports;
create trigger senior_report_award_points
after update of status on public.senior_weekly_reports
for each row
when (old.status is distinct from 'approved' and new.status='approved')
execute function public.award_points_for_approved_weekly_report();

revoke all on function public.award_points_for_approved_weekly_report() from public,anon,authenticated;

-- Serialize award issuance by nickname so concurrent requests cannot exceed three active awards.
create or replace function public.enforce_senior_award_limit()
returns trigger
language plpgsql
security definer
set search_path=public
as $$
declare active_count integer;
begin
  if new.status in ('Выдана','Ожидает исполнения') then
    perform pg_advisory_xact_lock(hashtextextended(lower(trim(new.target_nickname)),0));
    select count(*) into active_count
    from public.senior_distinction_awards
    where lower(target_nickname)=lower(trim(new.target_nickname))
      and status in ('Выдана','Ожидает исполнения')
      and (tg_op='INSERT' or id<>new.id);
    if active_count>=3 then
      raise exception 'У участника уже максимально 3 активные награды';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists senior_award_limit_guard on public.senior_distinction_awards;
create trigger senior_award_limit_guard
before insert or update of status,target_nickname
on public.senior_distinction_awards
for each row execute function public.enforce_senior_award_limit();
revoke all on function public.enforce_senior_award_limit() from public,anon,authenticated;

create or replace function public.issue_senior_distinction_award(
  p_target_nickname text,p_reason text,p_issuer_nickname text
)
returns jsonb
language plpgsql
security invoker
set search_path='public','auth'
as $$
declare target_id uuid; active_count integer; new_id uuid; clean_nickname text;
begin
  if not exists (
    select 1 from public.applications a
    where a.user_id=auth.uid() and a.status='Одобрена'
      and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5
  ) then raise exception 'Выдавать награду может только ранг 9.5+'; end if;
  clean_nickname:=trim(coalesce(p_target_nickname,''));
  if length(clean_nickname)<3 or length(trim(coalesce(p_reason,'')))<5 then
    raise exception 'Укажи участника и основание выдачи награды';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(lower(clean_nickname),0));
  select a.user_id into target_id from public.applications a
  where a.status='Одобрена' and lower(a.nickname)=lower(clean_nickname) limit 1;
  select count(*) into active_count from public.senior_distinction_awards
  where lower(target_nickname)=lower(clean_nickname)
    and status in ('Выдана','Ожидает исполнения');
  if active_count>=3 then raise exception 'У участника уже максимально 3 награды «За отличие»'; end if;
  insert into public.senior_distinction_awards(
    target_user_id,target_nickname,issued_by,issued_by_nickname,reason
  ) values (target_id,clean_nickname,auth.uid(),trim(p_issuer_nickname),trim(p_reason))
  returning id into new_id;
  return jsonb_build_object('id',new_id,'target_user_id',target_id);
end;
$$;
revoke all on function public.issue_senior_distinction_award(text,text,text) from public,anon;
grant execute on function public.issue_senior_distinction_award(text,text,text) to authenticated;

-- Point-shop approval is intentionally SECURITY DEFINER: all authorization checks are internal,
-- and the operation atomically updates the order, ledger, and resulting award/premium task.
create or replace function public.review_senior_point_shop_order(
  p_order_id uuid,p_approve boolean,p_reviewer_nickname text,p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path='public','auth'
as $$
declare
  o public.senior_point_shop_orders%rowtype;
  r public.senior_weekly_reports%rowtype;
  bal integer; spent integer; premium bigint; cnt integer; moscow_today date;
begin
  if not exists (
    select 1 from public.applications a
    where a.user_id=auth.uid() and a.status='Одобрена'
      and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5
  ) then raise exception 'Недостаточно прав для проверки магазина'; end if;

  select * into o from public.senior_point_shop_orders where id=p_order_id for update;
  if not found or o.status<>'pending' then raise exception 'Заявка уже обработана или не найдена'; end if;

  if not p_approve then
    update public.senior_point_shop_orders
    set status='rejected',reviewer_id=auth.uid(),reviewer_nickname=p_reviewer_nickname,
        reviewer_note=coalesce(p_note,''),reviewed_at=now()
    where id=o.id;
    return jsonb_build_object('status','rejected');
  end if;

  if o.item_type not in ('premium','award') then
    raise exception 'Этот товар временно недоступен: его действие ещё не подключено. Баллы не списаны.';
  end if;

  select * into r from public.senior_weekly_reports
  where id=o.report_id and user_id=o.user_id and status='approved' for update;
  if not found then raise exception 'Нет одобренного отчёта для покупки'; end if;

  moscow_today:=(now() at time zone 'Europe/Moscow')::date;
  if moscow_today>r.week_end+7 then raise exception 'Срок действия баллов истёк'; end if;

  select coalesce(sum(points_cost),0) into spent
  from public.senior_point_shop_orders where report_id=o.report_id and status='approved';
  bal:=greatest(0,coalesce(r.awarded_points,0)-10-spent);
  if o.points_cost>bal then raise exception 'Недостаточно доступных баллов. Доступно: %',bal; end if;

  if o.item_type='premium' then
    if o.amount_virts<=0 or o.amount_virts>50000000 or o.amount_virts<>o.points_cost*500000 then
      raise exception 'Неверная сумма премии';
    end if;
    select coalesce(sum(amount_virts),0) into premium
    from public.senior_point_shop_orders
    where report_id=o.report_id and status='approved' and item_type='premium';
    if premium+o.amount_virts>50000000 then raise exception 'Лимит премии 50 млн за отчёт'; end if;
  elsif o.item_type='award' then
    perform pg_advisory_xact_lock(hashtextextended(lower(trim(o.nickname)),0));
    select count(*) into cnt from public.senior_distinction_awards
    where lower(target_nickname)=lower(o.nickname)
      and status in ('Выдана','Ожидает исполнения');
    if cnt>=3 then raise exception 'Лимит наград «За отличие» — 3 штуки'; end if;
  end if;

  update public.senior_point_shop_orders
  set status='approved',reviewer_id=auth.uid(),reviewer_nickname=p_reviewer_nickname,
      reviewer_note=coalesce(p_note,''),reviewed_at=now()
  where id=o.id;

  insert into public.senior_point_transactions(
    user_id,nickname,week_start,transaction_type,category,points,details,created_by
  ) values (
    o.user_id,o.nickname,o.week_start,'spent','Магазин баллов: '||o.item_type,
    -o.points_cost,jsonb_build_object('order_id',o.id,'amount_virts',o.amount_virts),auth.uid()
  );

  if o.item_type='premium' then
    insert into public.senior_premium_tasks(
      target_user_id,target_nickname,amount_virts,reason,details,status,
      created_by,created_by_nickname,source_shop_order_id
    ) values (
      o.user_id,o.nickname,o.amount_virts,'Покупка премии в магазине баллов',
      'Назначена по одобренной заявке магазина. Требуется фактическая выплата.',
      'Ожидает выплаты',auth.uid(),coalesce(p_reviewer_nickname,'Руководство'),o.id
    );
  elsif o.item_type='award' then
    insert into public.senior_distinction_awards(
      target_user_id,target_nickname,issued_by,issued_by_nickname,reason
    ) values (
      o.user_id,o.nickname,auth.uid(),coalesce(p_reviewer_nickname,'Руководство'),
      'Приобретена в магазине баллов'
    );
  end if;
  return jsonb_build_object('status','approved','remaining_points',bal-o.points_cost);
end;
$$;
revoke all on function public.review_senior_point_shop_order(uuid,boolean,text,text) from public,anon;
grant execute on function public.review_senior_point_shop_order(uuid,boolean,text,text) to authenticated;

-- Minimal table grants; RLS policies remain the row-level authorization boundary.
revoke all on public.senior_point_transactions,public.senior_weekly_reports,
 public.senior_point_shop_orders,public.senior_point_purchases,
 public.senior_premium_tasks,public.senior_distinction_awards from anon,authenticated;

grant select on public.senior_point_transactions to authenticated;
grant select,insert on public.senior_point_shop_orders to authenticated;
grant select,insert on public.senior_weekly_reports to authenticated;
grant update(status,awarded_points,reviewer_id,reviewer_nickname,reviewer_note,reviewed_at,updated_at)
  on public.senior_weekly_reports to authenticated;
grant select,insert on public.senior_premium_tasks to authenticated;
grant update(status,completed_by,completed_by_nickname,completed_at,execution_note,
 cancelled_by,cancelled_by_nickname,cancelled_at,cancellation_reason)
  on public.senior_premium_tasks to authenticated;
grant select,insert on public.senior_distinction_awards to authenticated;
grant update(status,execution_note,completed_by,completed_by_nickname,completed_at,
 removed_by,removed_by_nickname,removed_at,removal_reason)
  on public.senior_distinction_awards to authenticated;
drop policy if exists "senior points insert reviewers" on public.senior_point_transactions;

-- Foreign-key indexes for joins and efficient referenced-row maintenance.
create index if not exists ix_aal_actor_id_fk on public.admin_action_logs(actor_id);
create index if not exists ix_aal_target_user_id_fk on public.admin_action_logs(target_user_id);
create index if not exists ix_applications_reviewed_by_fk on public.applications(reviewed_by);
create index if not exists ix_applications_user_id_fk on public.applications(user_id);
create index if not exists ix_council_attendance_user_id_fk on public.council_attendance(user_id);
create index if not exists ix_council_guest_approvals_user_id_fk on public.council_guest_approvals(council_user_id);
create index if not exists ix_council_guest_requests_guest_id_fk on public.council_guest_requests(guest_user_id);
create index if not exists ix_council_guest_requests_invited_by_fk on public.council_guest_requests(invited_by);
create index if not exists ix_council_meetings_called_by_fk on public.council_meetings(called_by);
create index if not exists ix_council_votes_user_id_fk on public.council_votes(user_id);
create index if not exists ix_discipline_issued_by_fk on public.family_disciplinary_actions(issued_by);
create index if not exists ix_discipline_removed_by_fk on public.family_disciplinary_actions(removed_by);
create index if not exists ix_discipline_appeals_reviewed_by_fk on public.family_discipline_appeals(reviewed_by);
create index if not exists ix_personnel_created_by_fk on public.family_personnel_events(created_by);
create index if not exists ix_rank_requests_reviewed_by_fk on public.rank_requests(reviewed_by);
create index if not exists ix_awards_completed_by_fk on public.senior_distinction_awards(completed_by);
create index if not exists ix_awards_issued_by_fk on public.senior_distinction_awards(issued_by);
create index if not exists ix_awards_removed_by_fk on public.senior_distinction_awards(removed_by);
create index if not exists ix_point_purchases_reviewer_fk on public.senior_point_purchases(reviewer_id);
create index if not exists ix_shop_orders_report_id_fk on public.senior_point_shop_orders(report_id);
create index if not exists ix_shop_orders_reviewer_fk on public.senior_point_shop_orders(reviewer_id);
create index if not exists ix_point_tx_created_by_fk on public.senior_point_transactions(created_by);
create index if not exists ix_premium_cancelled_by_fk on public.senior_premium_tasks(cancelled_by);
create index if not exists ix_premium_completed_by_fk on public.senior_premium_tasks(completed_by);
create index if not exists ix_premium_created_by_fk on public.senior_premium_tasks(created_by);
create index if not exists ix_premium_target_user_fk on public.senior_premium_tasks(target_user_id);
create index if not exists ix_sector_members_assigned_by_fk on public.senior_sector_members(assigned_by);
create index if not exists ix_sector_members_released_by_fk on public.senior_sector_members(released_by);
create index if not exists ix_sectors_created_by_fk on public.senior_sectors(created_by);
create index if not exists ix_sectors_lead_user_fk on public.senior_sectors(lead_user_id);
create index if not exists ix_senior_meetings_called_by_fk on public.senior_staff_meetings(called_by);
create index if not exists ix_weekly_reports_reviewer_fk on public.senior_weekly_reports(reviewer_id);

-- Avoid per-row re-evaluation of auth.uid() in simple RLS predicates.
drop policy if exists "Members can read own applications" on public.applications;
create policy "Members can read own applications" on public.applications for select to authenticated
using (user_id=(select auth.uid()));
drop policy if exists "Visitors can submit unlinked applications" on public.applications;
create policy "Visitors can submit unlinked applications" on public.applications for insert
with check (((user_id is null) or (user_id=(select auth.uid())))
 and status='На рассмотрении' and reviewed_at is null and reviewed_by is null and decision_note='');

drop policy if exists "Family admins can read all member profiles" on public.member_profiles;
create policy "Family admins can read all member profiles" on public.member_profiles for select to authenticated
using (exists(select 1 from public.family_admins a where a.user_id=(select auth.uid())));
drop policy if exists "Members can create own profile" on public.member_profiles;
create policy "Members can create own profile" on public.member_profiles for insert to authenticated
with check (user_id=(select auth.uid()));
drop policy if exists "Members can read own profile" on public.member_profiles;
create policy "Members can read own profile" on public.member_profiles for select to authenticated
using (user_id=(select auth.uid()));
drop policy if exists "Members can update own profile" on public.member_profiles;
create policy "Members can update own profile" on public.member_profiles for update to authenticated
using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));

 
-- Restrict point-shop requests to the actual report owner and implemented products.
drop policy if exists "senior shop insert own" on public.senior_point_shop_orders;
create policy "senior shop insert own" on public.senior_point_shop_orders
for insert to authenticated
with check (
  user_id=(select auth.uid()) and status='pending'
  and item_type in ('premium','award')
  and (
    (item_type='premium' and amount_virts>0 and amount_virts<=50000000
      and amount_virts=points_cost*500000)
    or (item_type='award' and points_cost=10 and amount_virts=0)
  )
  and exists (
    select 1 from public.applications a
    where a.user_id=(select auth.uid()) and a.status='Одобрена'
      and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric
        = any(array[7,8,9]::numeric[])
  )
  and exists (
    select 1 from public.senior_weekly_reports r
    where r.id=senior_point_shop_orders.report_id
      and r.user_id=(select auth.uid()) and r.status='approved'
      and r.week_start=senior_point_shop_orders.week_start
      and lower(r.nickname)=lower(senior_point_shop_orders.nickname)
      and (now() at time zone 'Europe/Moscow')::date<=r.week_end+7
  )
);

-- Also verify report nickname and exact award price inside the privileged approval RPC.
create or replace function public.review_senior_point_shop_order(
  p_order_id uuid,p_approve boolean,p_reviewer_nickname text,p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path='public','auth'
as $$
declare
  o public.senior_point_shop_orders%rowtype;
  r public.senior_weekly_reports%rowtype;
  bal integer; spent integer; premium bigint; cnt integer; moscow_today date;
begin
  if not exists (
    select 1 from public.applications a
    where a.user_id=auth.uid() and a.status='Одобрена'
      and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5
  ) then raise exception 'Недостаточно прав для проверки магазина'; end if;
  select * into o from public.senior_point_shop_orders where id=p_order_id for update;
  if not found or o.status<>'pending' then raise exception 'Заявка уже обработана или не найдена'; end if;
  if not p_approve then
    update public.senior_point_shop_orders
    set status='rejected',reviewer_id=auth.uid(),reviewer_nickname=p_reviewer_nickname,
        reviewer_note=coalesce(p_note,''),reviewed_at=now() where id=o.id;
    return jsonb_build_object('status','rejected');
  end if;
  if o.item_type not in ('premium','award') then
    raise exception 'Этот товар временно недоступен: его действие ещё не подключено. Баллы не списаны.';
  end if;
  select * into r from public.senior_weekly_reports
  where id=o.report_id and user_id=o.user_id and status='approved' for update;
  if not found then raise exception 'Нет одобренного отчёта для покупки'; end if;
  if lower(trim(o.nickname))<>lower(trim(r.nickname)) then
    raise exception 'Покупка не совпадает с участником отчёта';
  end if;
  moscow_today:=(now() at time zone 'Europe/Moscow')::date;
  if moscow_today>r.week_end+7 then raise exception 'Срок действия баллов истёк'; end if;
  select coalesce(sum(points_cost),0) into spent
  from public.senior_point_shop_orders where report_id=o.report_id and status='approved';
  bal:=greatest(0,coalesce(r.awarded_points,0)-10-spent);
  if o.points_cost>bal then raise exception 'Недостаточно доступных баллов. Доступно: %',bal; end if;
  if o.item_type='premium' then
    if o.amount_virts<=0 or o.amount_virts>50000000
       or o.amount_virts<>o.points_cost*500000 then raise exception 'Неверная сумма премии'; end if;
    select coalesce(sum(amount_virts),0) into premium
    from public.senior_point_shop_orders
    where report_id=o.report_id and status='approved' and item_type='premium';
    if premium+o.amount_virts>50000000 then raise exception 'Лимит премии 50 млн за отчёт'; end if;
  elsif o.item_type='award' then
    if o.points_cost<>10 or o.amount_virts<>0 then raise exception 'Неверная стоимость награды'; end if;
    perform pg_advisory_xact_lock(hashtextextended(lower(trim(o.nickname)),0));
    select count(*) into cnt from public.senior_distinction_awards
    where lower(target_nickname)=lower(o.nickname) and status in ('Выдана','Ожидает исполнения');
    if cnt>=3 then raise exception 'Лимит наград «За отличие» — 3 штуки'; end if;
  end if;
  update public.senior_point_shop_orders
  set status='approved',reviewer_id=auth.uid(),reviewer_nickname=p_reviewer_nickname,
      reviewer_note=coalesce(p_note,''),reviewed_at=now() where id=o.id;
  insert into public.senior_point_transactions(
    user_id,nickname,week_start,transaction_type,category,points,details,created_by
  ) values (
    o.user_id,o.nickname,o.week_start,'spent','Магазин баллов: '||o.item_type,
    -o.points_cost,jsonb_build_object('order_id',o.id,'amount_virts',o.amount_virts),auth.uid()
  );
  if o.item_type='premium' then
    insert into public.senior_premium_tasks(
      target_user_id,target_nickname,amount_virts,reason,details,status,
      created_by,created_by_nickname,source_shop_order_id
    ) values (
      o.user_id,o.nickname,o.amount_virts,'Покупка премии в магазине баллов',
      'Назначена по одобренной заявке магазина. Требуется фактическая выплата.',
      'Ожидает выплаты',auth.uid(),coalesce(p_reviewer_nickname,'Руководство'),o.id
    );
  elsif o.item_type='award' then
    insert into public.senior_distinction_awards(
      target_user_id,target_nickname,issued_by,issued_by_nickname,reason
    ) values (
      o.user_id,o.nickname,auth.uid(),coalesce(p_reviewer_nickname,'Руководство'),
      'Приобретена в магазине баллов'
    );
  end if;
  return jsonb_build_object('status','approved','remaining_points',bal-o.points_cost);
end;
$$;
revoke all on function public.review_senior_point_shop_order(uuid,boolean,text,text) from public,anon;
grant execute on function public.review_senior_point_shop_order(uuid,boolean,text,text) to authenticated;

 
-- Preserve the source weekly report on every point-shop debit and backfill existing ledger entries.
create or replace function public.review_senior_point_shop_order(
  p_order_id uuid,p_approve boolean,p_reviewer_nickname text,p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path='public','auth'
as $$
declare
  o public.senior_point_shop_orders%rowtype;
  r public.senior_weekly_reports%rowtype;
  bal integer; spent integer; premium bigint; cnt integer; moscow_today date;
begin
  if not exists (
    select 1 from public.applications a
    where a.user_id=auth.uid() and a.status='Одобрена'
      and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9.5
  ) then raise exception 'Недостаточно прав для проверки магазина'; end if;
  select * into o from public.senior_point_shop_orders where id=p_order_id for update;
  if not found or o.status<>'pending' then raise exception 'Заявка уже обработана или не найдена'; end if;
  if not p_approve then
    update public.senior_point_shop_orders
    set status='rejected',reviewer_id=auth.uid(),reviewer_nickname=p_reviewer_nickname,
        reviewer_note=coalesce(p_note,''),reviewed_at=now() where id=o.id;
    return jsonb_build_object('status','rejected');
  end if;
  if o.item_type not in ('premium','award') then
    raise exception 'Этот товар временно недоступен: его действие ещё не подключено. Баллы не списаны.';
  end if;
  select * into r from public.senior_weekly_reports
  where id=o.report_id and user_id=o.user_id and status='approved' for update;
  if not found then raise exception 'Нет одобренного отчёта для покупки'; end if;
  if lower(trim(o.nickname))<>lower(trim(r.nickname)) then
    raise exception 'Покупка не совпадает с участником отчёта';
  end if;
  moscow_today:=(now() at time zone 'Europe/Moscow')::date;
  if moscow_today>r.week_end+7 then raise exception 'Срок действия баллов истёк'; end if;
  select coalesce(sum(points_cost),0) into spent
  from public.senior_point_shop_orders where report_id=o.report_id and status='approved';
  bal:=greatest(0,coalesce(r.awarded_points,0)-10-spent);
  if o.points_cost>bal then raise exception 'Недостаточно доступных баллов. Доступно: %',bal; end if;
  if o.item_type='premium' then
    if o.amount_virts<=0 or o.amount_virts>50000000
       or o.amount_virts<>o.points_cost*500000 then raise exception 'Неверная сумма премии'; end if;
    select coalesce(sum(amount_virts),0) into premium
    from public.senior_point_shop_orders
    where report_id=o.report_id and status='approved' and item_type='premium';
    if premium+o.amount_virts>50000000 then raise exception 'Лимит премии 50 млн за отчёт'; end if;
  elsif o.item_type='award' then
    if o.points_cost<>10 or o.amount_virts<>0 then raise exception 'Неверная стоимость награды'; end if;
    perform pg_advisory_xact_lock(hashtextextended(lower(trim(o.nickname)),0));
    select count(*) into cnt from public.senior_distinction_awards
    where lower(target_nickname)=lower(o.nickname) and status in ('Выдана','Ожидает исполнения');
    if cnt>=3 then raise exception 'Лимит наград «За отличие» — 3 штуки'; end if;
  end if;
  update public.senior_point_shop_orders
  set status='approved',reviewer_id=auth.uid(),reviewer_nickname=p_reviewer_nickname,
      reviewer_note=coalesce(p_note,''),reviewed_at=now() where id=o.id;
  insert into public.senior_point_transactions(
    user_id,nickname,week_start,transaction_type,category,points,details,report_id,created_by
  ) values (
    o.user_id,o.nickname,o.week_start,'spent','Магазин баллов: '||o.item_type,
    -o.points_cost,jsonb_build_object('order_id',o.id,'amount_virts',o.amount_virts),
    o.report_id,auth.uid()
  );
  if o.item_type='premium' then
    insert into public.senior_premium_tasks(
      target_user_id,target_nickname,amount_virts,reason,details,status,
      created_by,created_by_nickname,source_shop_order_id
    ) values (
      o.user_id,o.nickname,o.amount_virts,'Покупка премии в магазине баллов',
      'Назначена по одобренной заявке магазина. Требуется фактическая выплата.',
      'Ожидает выплаты',auth.uid(),coalesce(p_reviewer_nickname,'Руководство'),o.id
    );
  elsif o.item_type='award' then
    insert into public.senior_distinction_awards(
      target_user_id,target_nickname,issued_by,issued_by_nickname,reason
    ) values (
      o.user_id,o.nickname,auth.uid(),coalesce(p_reviewer_nickname,'Руководство'),
      'Приобретена в магазине баллов'
    );
  end if;
  return jsonb_build_object('status','approved','remaining_points',bal-o.points_cost);
end;
$$;
revoke all on function public.review_senior_point_shop_order(uuid,boolean,text,text) from public,anon;
grant execute on function public.review_senior_point_shop_order(uuid,boolean,text,text) to authenticated;

update public.senior_point_transactions t
set report_id=o.report_id
from public.senior_point_shop_orders o
where t.details->>'order_id'=o.id::text
  and t.transaction_type='spent' and t.report_id is null
  and o.status='approved' and o.report_id is not null;
