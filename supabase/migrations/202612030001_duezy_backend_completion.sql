-- Additive Duezy backend completion migration.
-- Review in Supabase SQL Editor and apply only after explicit approval.
-- Existing records are never deleted or rewritten by this migration.

begin;

grant usage on schema public to authenticated;
grant select, insert, update, delete on table
  public.subjects,
  public.assignments,
  public.focus_sessions,
  public.exams,
  public.study_notes,
  public.notifications,
  public.activity_events,
  public.profiles,
  public.user_preferences
to authenticated;

-- RLS was already enabled on these tables during the read-only project audit.
-- Keep it enabled as a guard against accidental future table-level changes.
alter table public.subjects enable row level security;
alter table public.assignments enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.exams enable row level security;
alter table public.study_notes enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_events enable row level security;
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;

-- Composite keys make optional links owner-specific as well as record-specific.
create unique index if not exists subjects_id_user_id_uidx
  on public.subjects (id, user_id);
create unique index if not exists assignments_id_user_id_uidx
  on public.assignments (id, user_id);

-- A focus completion carries the countdown's persisted session id, so retries
-- after network errors cannot create a second completion row.
alter table public.focus_sessions
  add column if not exists idempotency_key text;
create unique index if not exists focus_sessions_user_idempotency_uidx
  on public.focus_sessions (user_id, idempotency_key);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'subjects_user_id_auth_fkey') then
    alter table public.subjects add constraint subjects_user_id_auth_fkey
      foreign key (user_id) references auth.users(id) on delete cascade not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'assignments_user_id_auth_fkey') then
    alter table public.assignments add constraint assignments_user_id_auth_fkey
      foreign key (user_id) references auth.users(id) on delete cascade not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'focus_sessions_user_id_auth_fkey') then
    alter table public.focus_sessions add constraint focus_sessions_user_id_auth_fkey
      foreign key (user_id) references auth.users(id) on delete cascade not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'exams_user_id_auth_fkey') then
    alter table public.exams add constraint exams_user_id_auth_fkey
      foreign key (user_id) references auth.users(id) on delete cascade not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'study_notes_user_id_auth_fkey') then
    alter table public.study_notes add constraint study_notes_user_id_auth_fkey
      foreign key (user_id) references auth.users(id) on delete cascade not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'notifications_user_id_auth_fkey') then
    alter table public.notifications add constraint notifications_user_id_auth_fkey
      foreign key (user_id) references auth.users(id) on delete cascade not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'activity_events_user_id_auth_fkey') then
    alter table public.activity_events add constraint activity_events_user_id_auth_fkey
      foreign key (user_id) references auth.users(id) on delete cascade not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_id_auth_fkey') then
    alter table public.profiles add constraint profiles_id_auth_fkey
      foreign key (id) references auth.users(id) on delete cascade not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'user_preferences_user_id_auth_fkey') then
    alter table public.user_preferences add constraint user_preferences_user_id_auth_fkey
      foreign key (user_id) references auth.users(id) on delete cascade not valid;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'assignments_subject_owner_fkey') then
    alter table public.assignments add constraint assignments_subject_owner_fkey
      foreign key (subject_id, user_id) references public.subjects(id, user_id)
      on delete set null (subject_id) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'exams_subject_owner_fkey') then
    alter table public.exams add constraint exams_subject_owner_fkey
      foreign key (subject_id, user_id) references public.subjects(id, user_id)
      on delete set null (subject_id) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'focus_sessions_subject_owner_fkey') then
    alter table public.focus_sessions add constraint focus_sessions_subject_owner_fkey
      foreign key (subject_id, user_id) references public.subjects(id, user_id)
      on delete set null (subject_id) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'study_notes_subject_owner_fkey') then
    alter table public.study_notes add constraint study_notes_subject_owner_fkey
      foreign key (subject_id, user_id) references public.subjects(id, user_id)
      on delete set null (subject_id) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'focus_sessions_assignment_owner_fkey') then
    alter table public.focus_sessions add constraint focus_sessions_assignment_owner_fkey
      foreign key (assignment_id, user_id) references public.assignments(id, user_id)
      on delete set null (assignment_id) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'study_notes_assignment_owner_fkey') then
    alter table public.study_notes add constraint study_notes_assignment_owner_fkey
      foreign key (assignment_id, user_id) references public.assignments(id, user_id)
      on delete set null (assignment_id) not valid;
  end if;
end;
$$;

-- Fail safely rather than committing partially trusted references when old rows
-- point to missing or cross-account records. Nothing is removed or rewritten.
do $$
declare
  item record;
begin
  for item in
    select c.conname, c.conrelid::regclass as table_name
    from pg_constraint c
    where c.contype = 'f'
      and c.conname in (
        'subjects_user_id_auth_fkey', 'assignments_user_id_auth_fkey',
        'focus_sessions_user_id_auth_fkey', 'exams_user_id_auth_fkey',
        'study_notes_user_id_auth_fkey', 'notifications_user_id_auth_fkey',
        'activity_events_user_id_auth_fkey', 'profiles_id_auth_fkey',
        'user_preferences_user_id_auth_fkey', 'assignments_subject_owner_fkey',
        'exams_subject_owner_fkey', 'focus_sessions_subject_owner_fkey',
        'study_notes_subject_owner_fkey', 'focus_sessions_assignment_owner_fkey',
        'study_notes_assignment_owner_fkey'
      ) and not c.convalidated
  loop
    execute format('alter table %s validate constraint %I', item.table_name, item.conname);
  end loop;
end;
$$;

-- Keep explicit authenticated CRUD policies alongside the project's existing
-- ownership policies. These policies use exactly the current user's row key.
do $$
declare
  item record;
  policy_name text;
  command_name text;
begin
  for item in select * from (values
    ('subjects', 'user_id'), ('assignments', 'user_id'),
    ('focus_sessions', 'user_id'), ('exams', 'user_id'),
    ('study_notes', 'user_id'), ('notifications', 'user_id'),
    ('activity_events', 'user_id'), ('profiles', 'id'),
    ('user_preferences', 'user_id')
  ) as owned(table_name, owner_column)
  loop
    foreach command_name in array array['select', 'insert', 'update', 'delete'] loop
      policy_name := item.table_name || '_authenticated_' || command_name || '_owner';
      if not exists (
        select 1 from pg_policies
        where schemaname = 'public' and tablename = item.table_name
          and policyname = policy_name
      ) then
        if command_name = 'select' then
          execute format('create policy %I on public.%I for select to authenticated using ((select auth.uid()) = %I)', policy_name, item.table_name, item.owner_column);
        elsif command_name = 'insert' then
          execute format('create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = %I)', policy_name, item.table_name, item.owner_column);
        elsif command_name = 'update' then
          execute format('create policy %I on public.%I for update to authenticated using ((select auth.uid()) = %I) with check ((select auth.uid()) = %I)', policy_name, item.table_name, item.owner_column, item.owner_column);
        else
          execute format('create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = %I)', policy_name, item.table_name, item.owner_column);
        end if;
      end if;
    end loop;
  end loop;
end;
$$;

commit;
