create index if not exists ix_family_announcements_created_by_fk on public.family_announcements(created_by);
create index if not exists ix_family_documents_council_meeting_id_fk on public.family_documents(council_meeting_id);
create index if not exists ix_family_documents_created_by_fk on public.family_documents(created_by);
create index if not exists ix_family_lotteries_created_by_fk on public.family_lotteries(created_by);
create index if not exists ix_family_lottery_tickets_user_id_fk on public.family_lottery_tickets(user_id);
create index if not exists ix_site_support_requests_user_id_fk on public.site_support_requests(user_id);
