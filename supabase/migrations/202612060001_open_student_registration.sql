-- Additive migration: open student registration with automatic active student role.
-- Preserves all existing admin accounts, permissions, records, and RLS policies.

begin;

alter table public.profiles
  add column if not exists role text not null default 'student',
  add column if not exists status text not null default 'active';

-- Backfill any profiles missing role/status without altering existing admins.
update public.profiles
set
  role = coalesce(nullif(role, ''), 'student'),
  status = coalesce(nullif(status, ''), 'active')
where role is null or role = '' or status is null or status = '';

create or replace function public.handle_new_student_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  display_name_val text;
  initials_val text;
begin
  display_name_val := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    'Student'
  );
  initials_val := upper(substr(display_name_val, 1, 1));

  insert into public.profiles (id, email, display_name, avatar_initials, role, status)
  values (new.id, coalesce(new.email, ''), display_name_val, coalesce(nullif(initials_val, ''), 'S'), 'student', 'active')
  on conflict (id) do update
    set email = excluded.email,
        role = coalesce(nullif(public.profiles.role, ''), 'student'),
        status = coalesce(nullif(public.profiles.status, ''), 'active');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_student_profile on auth.users;
create trigger on_auth_user_created_student_profile
  after insert on auth.users
  for each row execute procedure public.handle_new_student_profile();

commit;
