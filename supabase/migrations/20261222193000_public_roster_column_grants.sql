-- Anonymous visitors see the public roster but not internal auth user UUIDs.
revoke select on public.member_roster from anon;
grant select(id,nickname,game_rank,created_at,status)
on public.member_roster to anon;
