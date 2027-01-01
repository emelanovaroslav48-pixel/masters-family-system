-- Prevent self-assigned ranks through profile INSERT/UPSERT and synchronize
-- the protected profile rank when an application is approved or its rank changes.
create or replace function public.guard_deputy_rank_updates()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  is_admin boolean;
  deputy_rank numeric;
  allowed_rank numeric;
  previous_rank numeric;
  approved_rank text;
begin
  select exists (
    select 1 from public.family_admins fa
    where fa.user_id = (select auth.uid())
  ) into is_admin;

  if is_admin then
    return new;
  end if;

  -- New users may submit a claimed rank in the application form, but that
  -- claim must not become an authorization rank before approval.
  if tg_op = 'INSERT' and tg_table_name = 'member_profiles' then
    if new.user_id = (select auth.uid()) then
      select a.game_rank into approved_rank
      from public.applications a
      where a.user_id = new.user_id and a.status = 'Одобрена'
      order by a.created_at desc
      limit 1;
      new.game_rank := coalesce(approved_rank, '');
    end if;
    return new;
  end if;

  deputy_rank := coalesce(public.current_member_rank(), 0);

  if tg_table_name = 'member_profiles' and old.user_id = (select auth.uid()) then
    if new.game_rank is distinct from old.game_rank then
      raise exception 'Нельзя самостоятельно изменять игровой ранг.';
    end if;
    return new;
  end if;

  if deputy_rank < 9.5 then
    raise exception 'Недостаточно полномочий для изменения данных участника.';
  end if;

  if tg_table_name = 'applications'
     and old.status = 'На рассмотрении'
     and new.status in ('Одобрена', 'Отклонена') then
    if new.reviewed_by is distinct from (select auth.uid())
       or new.reviewed_at is null
       or (to_jsonb(new) - 'status' - 'decision_note' - 'reviewed_at' - 'reviewed_by')
          is distinct from
          (to_jsonb(old) - 'status' - 'decision_note' - 'reviewed_at' - 'reviewed_by') then
      raise exception 'Заместитель может только принять решение по заявке на вступление.';
    end if;
    if new.status = 'Одобрена'
       and coalesce(nullif(regexp_replace(coalesce(new.game_rank, ''), '[^0-9.]', '', 'g'), '')::numeric, 0) > 9 then
      raise exception 'Заместитель может одобрять вступление только с рангом [9] или ниже.';
    end if;
    return new;
  end if;

  if (to_jsonb(new) - 'game_rank' - 'updated_at')
       is distinct from
     (to_jsonb(old) - 'game_rank' - 'updated_at') then
    raise exception 'Заместитель может изменять только игровой ранг в пределах своих полномочий.';
  end if;

  previous_rank := coalesce(nullif(regexp_replace(coalesce(old.game_rank, ''), '[^0-9.]', '', 'g'), '')::numeric, 0);
  if new.game_rank is distinct from old.game_rank and previous_rank > 9 then
    raise exception 'Заместитель не может изменять ранги [9.5] и [10].';
  end if;

  select coalesce(nullif(regexp_replace(coalesce(rr.requested_rank, ''), '[^0-9.]', '', 'g'), '')::numeric, 99)
    into allowed_rank
  from public.rank_requests rr
  where rr.user_id = new.user_id
    and rr.status = 'На рассмотрении'
    and rr.requested_rank = new.game_rank
  order by rr.created_at desc
  limit 1;

  -- Approval of a new member also synchronizes the profile. In that case the
  -- approved application itself is the authoritative source for the rank.
  if allowed_rank is null then
    select coalesce(nullif(regexp_replace(coalesce(a.game_rank, ''), '[^0-9.]', '', 'g'), '')::numeric, 99)
      into allowed_rank
    from public.applications a
    where a.user_id = new.user_id
      and a.status = 'Одобрена'
      and a.game_rank = new.game_rank
    order by a.created_at desc
    limit 1;
  end if;

  if new.game_rank is distinct from old.game_rank
     and (allowed_rank is null or allowed_rank > 9) then
    raise exception 'Разрешено повышение только до [9] включительно и при наличии кадровой записи.';
  end if;

  return new;
end;
$function$;

drop trigger if exists guard_deputy_member_profile_rank_inserts on public.member_profiles;
create trigger guard_deputy_member_profile_rank_inserts
before insert on public.member_profiles
for each row execute function public.guard_deputy_rank_updates();

create or replace function public.sync_approved_member_profile_rank()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.status = 'Одобрена' and new.user_id is not null then
    update public.member_profiles mp
    set game_rank = new.game_rank,
        updated_at = now()
    where mp.user_id = new.user_id
      and mp.game_rank is distinct from new.game_rank;
  end if;
  return new;
end;
$function$;

revoke all on function public.sync_approved_member_profile_rank() from public, anon, authenticated;
drop trigger if exists sync_approved_member_profile_rank_trigger on public.applications;
create trigger sync_approved_member_profile_rank_trigger
after insert or update on public.applications
for each row execute function public.sync_approved_member_profile_rank();

-- This helper only returns the caller's own rank; anonymous callers have no
-- profile. Remove the unnecessary public/anon RPC exposure.
revoke execute on function public.current_member_rank() from anon;

-- Pin the trigger function's search path (it only reads OLD/NEW fields).
create or replace function public.prevent_finalized_support_request_changes()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if old.status in ('Решено', 'Закрыто') then
    raise exception 'Обращение уже решено или закрыто. Изменения запрещены.';
  end if;
  return new;
end;
$function$;
