-- Official family document archive and type-specific permissions.
create table if not exists public.family_documents (
  id uuid primary key default gen_random_uuid(),
  document_type text not null check (document_type in ('Указ','Приказ','Распоряжение','Постановление')),
  document_number integer not null check (document_number > 0),
  document_date date not null default current_date,
  title text not null check (char_length(btrim(title)) between 3 and 180),
  basis text not null default '' check (char_length(basis) <= 1500),
  body text not null check (char_length(btrim(body)) between 3 and 12000),
  scope text not null default 'Семья' check (scope in ('Семья','Совет Семьи','Семейный Отряд Каптов')),
  signer_nickname text not null,
  signer_rank text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_by_nickname text not null default '',
  council_meeting_id uuid references public.council_meetings(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (document_type, document_number)
);

alter table public.family_documents enable row level security;

drop policy if exists "Family documents are visible to everyone" on public.family_documents;
create policy "Family documents are visible to everyone"
on public.family_documents for select to anon, authenticated using (true);

drop policy if exists "Authorized leaders can create family documents" on public.family_documents;
create policy "Authorized leaders can create family documents"
on public.family_documents for insert to authenticated
with check (
  created_by = (select auth.uid())
  and (
    (
      document_type <> 'Постановление'
      and exists (select 1 from public.family_admins fa where fa.user_id = (select auth.uid()))
    )
    or (document_type = 'Указ' and public.current_member_rank() >= 10)
    or (document_type = 'Приказ' and public.current_member_rank() >= 9.5)
    or (
      document_type = 'Распоряжение'
      and (
        public.current_member_rank() >= 9.5
        or (
          public.current_member_rank() >= 9
          and council_meeting_id is not null
          and exists (select 1 from public.council_meetings cm where cm.id=council_meeting_id and cm.status='approved' and cm.approval_status='approved')
          and exists (
            select 1 from public.family_personnel_events e
            where e.target_user_id=(select auth.uid()) and e.to_position='Председатель Совета'
              and not exists (
                select 1 from public.family_personnel_events later
                where later.target_user_id=e.target_user_id and later.created_at>e.created_at and later.from_position='Председатель Совета'
              )
          )
        )
      )
    )
    or (
      document_type = 'Постановление'
      and public.current_member_rank() >= 9
      and council_meeting_id is not null
      and exists (select 1 from public.council_meetings cm where cm.id=council_meeting_id and cm.status='approved' and cm.approval_status='approved')
      and exists (
        select 1 from public.family_personnel_events e
        where e.target_user_id=(select auth.uid()) and e.to_position='Председатель Совета'
          and not exists (
            select 1 from public.family_personnel_events later
            where later.target_user_id=e.target_user_id and later.created_at>e.created_at and later.from_position='Председатель Совета'
          )
      )
    )
  )
);

drop policy if exists "Only rank 9.5 and 10 can delete family documents" on public.family_documents;
create policy "Only rank 9.5 and 10 can delete family documents"
on public.family_documents for delete to authenticated
using (
  public.current_member_rank() >= 9.5
  or exists (select 1 from public.family_admins fa where fa.user_id = (select auth.uid()))
);

grant select on public.family_documents to anon, authenticated;
grant insert, delete on public.family_documents to authenticated;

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
)
returns public.family_documents
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_number integer;
  v_row public.family_documents;
  v_rank numeric := public.current_member_rank();
  v_admin boolean := exists (select 1 from public.family_admins fa where fa.user_id = (select auth.uid()));
  v_is_chair boolean := exists (
    select 1 from public.family_personnel_events e
    where e.target_user_id=(select auth.uid()) and e.to_position='Председатель Совета'
      and not exists (
        select 1 from public.family_personnel_events later
        where later.target_user_id=e.target_user_id and later.created_at>e.created_at and later.from_position='Председатель Совета'
      )
  );
  v_meeting_approved boolean := exists (
    select 1 from public.council_meetings cm
    where cm.id=p_council_meeting_id and cm.status='approved' and cm.approval_status='approved'
  );
begin
  if auth.uid() is null then raise exception 'Необходимо войти в аккаунт'; end if;

  if not (
    (v_admin and p_document_type <> 'Постановление')
    or (p_document_type = 'Указ' and v_rank >= 10)
    or (p_document_type = 'Приказ' and v_rank >= 9.5)
    or (p_document_type = 'Распоряжение' and (v_rank >= 9.5 or (v_rank >= 9 and v_is_chair and v_meeting_approved)))
    or (p_document_type = 'Постановление' and v_rank >= 9 and v_is_chair and v_meeting_approved)
  ) then raise exception 'Недостаточно полномочий для создания документа этого вида'; end if;

  perform pg_advisory_xact_lock(hashtextextended(p_document_type, 0));
  select coalesce(max(d.document_number), 0) + 1
    into v_number
    from public.family_documents d
   where d.document_type = p_document_type;

  insert into public.family_documents(
    document_type, document_number, document_date, title, basis, body,
    scope, signer_nickname, signer_rank, created_by, created_by_nickname,
    council_meeting_id
  ) values (
    p_document_type, v_number, coalesce(p_document_date, current_date),
    btrim(p_title), coalesce(p_basis,''), btrim(p_body),
    coalesce(p_scope,'Семья'), btrim(p_signer_nickname), coalesce(p_signer_rank,''),
    auth.uid(), coalesce(p_creator_nickname,''), p_council_meeting_id
  ) returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.create_family_document(text,date,text,text,text,text,text,text,text,uuid) from public, anon;
grant execute on function public.create_family_document(text,date,text,text,text,text,text,text,text,uuid) to authenticated;

-- Import the existing numbered decrees without changing their original numbers.
insert into public.family_documents
(document_type, document_number, document_date, title, basis, body, scope, signer_nickname, signer_rank, created_by_nickname)
values
('Указ',136,'2026-09-08','Об изменении структуры руководства и создании Совета Семьи','','Упразднена должность Заместителя Главного Мастера [9]. Создан Совет Семьи; учреждены должности Представителя Совета [9] и Члена Совета [9]. Ранг Советника Семьи изменён с [9] на [8.5].','Семья','Ярик Мастер','Главный Мастер [10]','Ярик Мастер'),
('Указ',137,'2026-09-08','Об утверждении Положения «О Совете Семьи»','','Утверждено Положение «О Совете Семьи», определяющее статус, состав, полномочия и порядок деятельности Совета.','Семья','Ярик Мастер','Главный Мастер [10]','Ярик Мастер'),
('Указ',138,'2026-09-08','О внесении изменений в положения о Старшем Составе и Советнике Семьи','','Внесены изменения в Положение «О Старшем Составе» и Положение «О Советнике Семьи» в связи с обновлением структуры и рангов руководства.','Семья','Ярик Мастер','Главный Мастер [10]','Ярик Мастер'),
('Указ',139,'2026-09-12','Об амнистии Виталика Мастера','','Отменены ограничения, установленные указом № 116 от 01.03.2026, в отношении Виталика Мастера; он исключён из Чёрного списка Старшего Состава. Установлен испытательный срок до 12.10.2026.','Семья','Ярик Мастер','Главный Мастер [10]','Ярик Мастер'),
('Указ',140,'2026-09-12','О назначении Виталика Мастера на должность Старшего Мастера','','Виталик Мастер назначен Старшим Мастером [7] с предоставлением соответствующих обязанностей и полномочий. Установлен испытательный срок до 17.09.2026.','Семья','Ярик Мастер','Главный Мастер [10]','Ярик Мастер'),
('Указ',141,'2026-09-27','О назначении Виталика Мастера на должность Мастера Наставника','','Виталик Мастер освобождён от должности Старшего Мастера [7] и соответствующих полномочий, назначен Мастером Наставником [8].','Семья','Ярик Мастер','Главный Мастер [10]','Ярик Мастер'),
('Указ',142,'2026-10-22','О назначении Ника Мастера на должность Председателя Совета','','Ник Мастер назначен Председателем Совета [9] с предоставлением соответствующих должностных обязанностей и полномочий.','Семья','Ярик Мастер','Главный Мастер [10]','Ярик Мастер'),
('Указ',143,'2026-12-20','О снятии Виталика Мастера с должности Мастера Наставника','','Виталик Мастер снят с должности Мастера Наставника [8] и освобождён от должностных обязанностей и полномочий в связи с нарушением п. 5.1 ПС. Ему присвоен ранг [6]. Указ вступает в силу со дня подписания и опубликования.','Семья','Ярик Мастер','Главный Мастер [10]','Ярик Мастер')
on conflict (document_type, document_number) do nothing;
