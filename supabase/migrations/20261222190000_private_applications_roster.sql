-- Keep private application data separate from the public approved-member roster.
-- The live SQL was applied directly to Supabase during the 2026-12-22 audit.

create table if not exists public.member_roster (
  id uuid primary key references public.applications(id) on delete cascade,
  user_id uuid null,
  nickname text not null,
  game_rank text not null,
  created_at timestamptz not null,
  status text not null default 'Одобрена' check (status='Одобрена')
);
create index if not exists member_roster_user_id_idx on public.member_roster(user_id);
alter table public.member_roster enable row level security;
drop policy if exists "Public can read approved member roster" on public.member_roster;
create policy "Public can read approved member roster"
on public.member_roster for select to anon,authenticated using (true);
revoke all on public.member_roster from anon,authenticated;
grant select on public.member_roster to anon,authenticated;

create or replace function public.sync_approved_member_roster()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
  if tg_op='DELETE' then
    delete from public.member_roster where id=old.id;
    return old;
  end if;
  if new.status='Одобрена' then
    insert into public.member_roster(id,user_id,nickname,game_rank,created_at,status)
    values(new.id,new.user_id,new.nickname,new.game_rank,new.created_at,'Одобрена')
    on conflict(id) do update set
      user_id=excluded.user_id,nickname=excluded.nickname,game_rank=excluded.game_rank,
      created_at=excluded.created_at,status='Одобрена';
  else
    delete from public.member_roster where id=new.id;
  end if;
  return new;
end;
$$;
revoke all on function public.sync_approved_member_roster() from public,anon,authenticated;

drop trigger if exists sync_approved_member_roster_trigger on public.applications;
create trigger sync_approved_member_roster_trigger
after insert or delete or update of status,user_id,nickname,game_rank,created_at
on public.applications for each row execute function public.sync_approved_member_roster();

insert into public.member_roster(id,user_id,nickname,game_rank,created_at,status)
select id,user_id,nickname,game_rank,created_at,'Одобрена'
from public.applications where status='Одобрена'
on conflict(id) do update set
 user_id=excluded.user_id,nickname=excluded.nickname,game_rank=excluded.game_rank,
 created_at=excluded.created_at,status='Одобрена';
delete from public.member_roster r
where not exists(select 1 from public.applications a where a.id=r.id and a.status='Одобрена');

drop view if exists public.approved_member_roster;
revoke select on public.applications from anon;
revoke select (id,user_id,nickname,game_rank,created_at,status) on public.applications from anon;
drop policy if exists "Anonymous visitors can read approved member roster" on public.applications;
drop policy if exists "Approved members and family admins can read applications" on public.applications;
drop policy if exists "Members can read own applications" on public.applications;
drop policy if exists "Family admins read all applications" on public.applications;
create policy "Applicants and family admins read applications"
on public.applications for select to authenticated
using (
 user_id=(select auth.uid())
 or exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
);

drop policy if exists "Senior members issue disciplinary actions" on public.family_disciplinary_actions;
create policy "Senior members issue disciplinary actions"
on public.family_disciplinary_actions for insert to authenticated with check (
 issued_by=(select auth.uid()) and status='Действует'
 and removed_by is null and removed_at is null
 and coalesce(removed_by_nickname,'')='' and coalesce(removal_reason,'')=''
 and (target_user_id is null or exists(
   select 1 from public.member_roster target where target.user_id=family_disciplinary_actions.target_user_id
 ))
 and (
   exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
   or exists(select 1 from public.applications ap where ap.user_id=(select auth.uid())
     and ap.status='Одобрена'
     and nullif(regexp_replace(coalesce(ap.game_rank,''),'[^0-9.]','','g'),'') is not null
     and nullif(regexp_replace(coalesce(ap.game_rank,''),'[^0-9.]','','g'),'')::numeric>=7)
 )
);

drop policy if exists "Council leadership invite guests" on public.council_guest_requests;
create policy "Council leadership invite guests"
on public.council_guest_requests for insert to authenticated with check (
 invited_by=(select auth.uid())
 and exists(select 1 from public.council_meetings m where m.id=council_guest_requests.meeting_id and m.status in ('planned','in_progress'))
 and (
   select count(*) from public.council_attendance ca
   join public.member_roster mr on mr.user_id=ca.user_id
   where ca.meeting_id=council_guest_requests.meeting_id and ca.status='accepted'
     and nullif(regexp_replace(coalesce(mr.game_rank,''),'[^0-9.]','','g'),'') is not null
     and nullif(regexp_replace(coalesce(mr.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9
 ) < 3
 and (
   exists(select 1 from public.family_admins fa where fa.user_id=(select auth.uid()))
   or exists(select 1 from public.applications a where a.user_id=(select auth.uid())
     and a.status='Одобрена'
     and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'') is not null
     and nullif(regexp_replace(coalesce(a.game_rank,''),'[^0-9.]','','g'),'')::numeric>=9)
 )
);
