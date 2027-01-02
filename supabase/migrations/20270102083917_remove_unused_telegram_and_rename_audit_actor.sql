begin;

-- The Telegram fields are no longer collected or used by the site.
-- A live-data check confirmed all values were empty before dropping them.
alter table public.applications drop column if exists telegram;
alter table public.member_profiles drop column if exists telegram;

-- This column stores the operator's nickname, not an email address.
alter table public.admin_action_logs rename column actor_email to actor_nickname;

commit;
