-- Allow the active Chair of the Family Council to issue operational orders regardless of game rank.
create or replace function public.create_family_document(
  p_document_type text,
  p_document_date date,
  p_title text,
  p_basis text,
  p_body text,
  p_scope text,
  p_signer_nickname text,
  p_signer_rank text,
  p_creator_nickname text,
  p_council_meeting_id uuid default null
) returns public.family_documents
language plpgsql
set search_path = ''
as $function$
declare
  v_number integer;
  v_row public.family_documents;
  v_rank numeric := public.current_member_rank();
  v_is_chair boolean := exists (
    select 1 from public.family_personnel_events e
    where e.target_user_id = (select auth.uid())
      and e.to_position = 'Председатель Совета'
      and not exists (
        select 1 from public.family_personnel_events later
        where later.target_user_id = e.target_user_id
          and later.created_at > e.created_at
          and later.from_position = 'Председатель Совета'
      )
  );
  v_meeting_approved boolean := exists (
    select 1 from public.council_meetings cm
    where cm.id = p_council_meeting_id
      and cm.status = 'approved'
      and cm.approval_status = 'approved'
  );
begin
  if (select auth.uid()) is null then raise exception 'Необходимо войти в аккаунт'; end if;
  if not (
    (p_document_type = 'Указ' and v_rank >= 10)
    or (p_document_type = 'Приказ' and v_rank >= 9.5 and v_rank <= 10)
    or (p_document_type = 'Распоряжение' and ((v_rank >= 9 and v_rank <= 10) or v_is_chair))
    or (p_document_type = 'Постановление' and (v_rank >= 10 or (v_is_chair and v_meeting_approved)))
  ) then raise exception 'Недостаточно полномочий для создания документа этого вида'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_document_type, 0));
  select coalesce(max(d.document_number), 0) + 1 into v_number
  from public.family_documents d where d.document_type = p_document_type;
  insert into public.family_documents(
    document_type, document_number, document_date, title, basis, body,
    scope, signer_nickname, signer_rank, created_by, created_by_nickname, council_meeting_id
  ) values (
    p_document_type, v_number, coalesce(p_document_date, current_date),
    btrim(p_title), coalesce(p_basis, ''), btrim(p_body), coalesce(p_scope, 'Семья'),
    btrim(p_signer_nickname), coalesce(p_signer_rank, ''), (select auth.uid()),
    coalesce(p_creator_nickname, ''), p_council_meeting_id
  ) returning * into v_row;
  return v_row;
end;
$function$;

drop policy if exists "Authorized leaders can create family documents" on public.family_documents;
create policy "Authorized leaders can create family documents"
on public.family_documents for insert to authenticated
with check (
  created_by = (select auth.uid()) and (
    (document_type = 'Указ' and public.current_member_rank() >= 10)
    or (document_type = 'Приказ' and public.current_member_rank() >= 9.5 and public.current_member_rank() <= 10)
    or (document_type = 'Распоряжение' and (
      (public.current_member_rank() >= 9 and public.current_member_rank() <= 10)
      or exists (
        select 1 from public.family_personnel_events e
        where e.target_user_id = (select auth.uid()) and e.to_position = 'Председатель Совета'
          and not exists (
            select 1 from public.family_personnel_events later
            where later.target_user_id = e.target_user_id and later.created_at > e.created_at
              and later.from_position = 'Председатель Совета'
          )
      )
    ))
    or (document_type = 'Постановление' and (
      public.current_member_rank() >= 10
      or (
        council_meeting_id is not null
        and exists (select 1 from public.council_meetings cm where cm.id = family_documents.council_meeting_id
          and cm.status = 'approved' and cm.approval_status = 'approved')
        and exists (
          select 1 from public.family_personnel_events e
          where e.target_user_id = (select auth.uid()) and e.to_position = 'Председатель Совета'
            and not exists (
              select 1 from public.family_personnel_events later
              where later.target_user_id = e.target_user_id and later.created_at > e.created_at
                and later.from_position = 'Председатель Совета'
            )
        )
      )
    ))
  )
);