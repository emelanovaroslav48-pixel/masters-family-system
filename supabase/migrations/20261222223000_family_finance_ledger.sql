create table if not exists public.family_finance_transactions (
  id uuid primary key default gen_random_uuid(),
  operation_type text not null check (operation_type in ('income','expense')),
  category text not null check (length(btrim(category)) between 2 and 80),
  description text not null check (length(btrim(description)) between 2 and 1000),
  amount numeric(14,2) not null check (amount > 0),
  occurred_at timestamptz not null default now(),
  sector_id uuid not null references public.senior_sectors(id),
  created_by uuid not null default auth.uid(),
  created_by_nickname text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists family_finance_transactions_occurred_at_idx
  on public.family_finance_transactions (occurred_at desc);
create index if not exists family_finance_transactions_sector_id_idx
  on public.family_finance_transactions (sector_id);

create or replace function public.set_family_finance_transaction_author()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_nickname text;
begin
  select a.nickname into v_nickname
  from public.applications a
  where a.user_id = auth.uid()
    and a.status = 'Одобрена'
  order by a.created_at desc
  limit 1;

  if v_nickname is null then
    raise exception 'Нет действующей одобренной заявки участника';
  end if;

  new.created_by := auth.uid();
  new.created_by_nickname := v_nickname;
  new.created_at := now();
  return new;
end;
$$;

revoke all on function public.set_family_finance_transaction_author() from public, anon, authenticated;

drop trigger if exists set_family_finance_transaction_author on public.family_finance_transactions;
create trigger set_family_finance_transaction_author
before insert on public.family_finance_transactions
for each row execute function public.set_family_finance_transaction_author();

alter table public.family_finance_transactions enable row level security;

revoke all on table public.family_finance_transactions from public, anon;
grant select, insert on table public.family_finance_transactions to authenticated;
revoke update, delete, truncate on table public.family_finance_transactions from authenticated;

drop policy if exists family_finance_read_senior on public.family_finance_transactions;
create policy family_finance_read_senior
on public.family_finance_transactions
for select to authenticated
using (
  exists (select 1 from public.family_admins fa where fa.user_id = (select auth.uid()))
  or exists (
    select 1 from public.applications a
    where a.user_id = (select auth.uid())
      and a.status = 'Одобрена'
      and nullif(regexp_replace(coalesce(a.game_rank,''), '[^0-9.]', '', 'g'), '')::numeric >= 7
  )
);

drop policy if exists family_finance_insert_authorized on public.family_finance_transactions;
create policy family_finance_insert_authorized
on public.family_finance_transactions
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and exists (
    select 1 from public.applications a
    where a.user_id = (select auth.uid())
      and a.status = 'Одобрена'
      and a.nickname = created_by_nickname
      and (
        nullif(regexp_replace(coalesce(a.game_rank,''), '[^0-9.]', '', 'g'), '')::numeric >= 9.5
        or exists (
          select 1
          from public.senior_sectors s
          where s.id = sector_id
            and s.status = 'active'
            and s.name in ('Сектор финансов и накоплений','Сектор финансового контроля и аудита')
            and (
              s.lead_user_id = (select auth.uid())
              or lower(s.lead_nickname) = lower(a.nickname)
              or exists (
                select 1 from public.senior_sector_members sm
                where sm.sector_id = s.id
                  and sm.status = 'active'
                  and (
                    sm.user_id = (select auth.uid())
                    or (sm.user_id is null and lower(sm.nickname) = lower(a.nickname))
                  )
              )
            )
        )
      )
  )
  and exists (
    select 1 from public.senior_sectors s
    where s.id = sector_id
      and s.status = 'active'
      and s.name in ('Сектор финансов и накоплений','Сектор финансового контроля и аудита')
  )
);

create or replace view public.family_finance_balance with (security_invoker = true) as
select
  coalesce(sum(case when operation_type = 'income' then amount else -amount end), 0)::numeric(16,2) as balance,
  count(*)::bigint as operations_count,
  coalesce(sum(amount) filter (where operation_type = 'income'),0)::numeric(16,2) as total_income,
  coalesce(sum(amount) filter (where operation_type = 'expense'),0)::numeric(16,2) as total_expense
from public.family_finance_transactions;

revoke all on table public.family_finance_balance from public, anon, authenticated;
grant select on table public.family_finance_balance to authenticated;
