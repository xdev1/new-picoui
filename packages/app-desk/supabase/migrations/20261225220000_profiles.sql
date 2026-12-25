-- Profiles: what the apps show of an account. And former members: a removed member's row stays, so what refers to
-- it keeps its author.

-- An account's profile. `auth.users` is the account to sign in with, which the API does not show.
create table public.profiles (
  user_id uuid primary key references auth.users on delete cascade,
  name text not null default '',
  -- A URL; none yet.
  picture text not null default ''
);

-- Every account has one, made with it: its name the account's (from the sign-up), else its email address' first part.
create function private.make_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1), ''));

  return new;
end;
$$;

create trigger make_profile after insert on auth.users
  for each row execute function private.make_profile();

insert into public.profiles (user_id, name)
select id, coalesce(nullif(raw_user_meta_data ->> 'name', ''), split_part(email, '@', 1), '') from auth.users;

-- A removed member: the row stays, with when. Such a member is none for the rules.
alter table public.memberships add column removed_at timestamptz;

create or replace function private.is_member(tenant uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.memberships
    where tenant_id = tenant and user_id = (select auth.uid()) and removed_at is null
  );
$$;

create or replace function private.is_admin(tenant uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.memberships
    where tenant_id = tenant and user_id = (select auth.uid()) and role = 'admin' and removed_at is null
  );
$$;

-- Whether the user and another account are in one tenant: the user as a member, the other also as a former one.
create function private.is_fellow(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.memberships as own
    join public.memberships as theirs on theirs.tenant_id = own.tenant_id
    where own.user_id = (select auth.uid()) and own.removed_at is null and theirs.user_id = other
  );
$$;

grant execute on function private.is_fellow to authenticated;

alter table public.profiles enable row level security;

grant select, update (name, picture) on public.profiles to authenticated;

create policy "Users read their own and their fellow members' profiles" on public.profiles
  for select to authenticated using (user_id = (select auth.uid()) or private.is_fellow(user_id));
create policy "Users change their own profile" on public.profiles
  for update to authenticated using (user_id = (select auth.uid()));

-- A member is removed by `removed_at`, never by deleting the row.
drop policy "Administrators remove members" on public.memberships;
revoke delete on public.memberships from authenticated;

-- Adding a former member again makes the same row a member's.
create or replace function public.add_member(tenant uuid, email text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  member uuid;
begin
  if not private.is_admin(tenant) then
    raise exception 'Only administrators add members.';
  end if;

  select id into member from auth.users where lower(users.email) = lower(add_member.email);

  if member is null then
    raise exception 'Nobody has an account with this email address.';
  end if;

  insert into public.memberships (tenant_id, user_id) values (tenant, member)
  on conflict (tenant_id, user_id) do update set removed_at = null;
end;
$$;

-- A tenant's members and former members with their names and email addresses, for its members.
drop function public.tenant_members;

create function public.tenant_members(tenant uuid)
returns table (user_id uuid, name text, email text, role text, removed boolean)
language sql stable security definer set search_path = '' as $$
  select memberships.user_id, profiles.name, users.email::text, memberships.role, memberships.removed_at is not null
  from public.memberships
  join auth.users on users.id = memberships.user_id
  join public.profiles on profiles.user_id = memberships.user_id
  where memberships.tenant_id = tenant and private.is_member(tenant)
  order by memberships.removed_at is not null, users.email;
$$;

revoke execute on function public.tenant_members from public, anon;
grant execute on function public.tenant_members to authenticated;

-- Notes: a note's author is a member of its tenant (also a former one), named by the profile. An account that is
-- deleted leaves its notes without an author.
update public.notes_notes set author = null
where not exists (
  select from public.memberships
  where memberships.tenant_id = notes_notes.tenant_id and memberships.user_id = notes_notes.author
);

alter table public.notes_notes
  drop constraint notes_notes_author_fkey,
  drop column author_name,
  add constraint notes_notes_author_member foreign key (tenant_id, author)
    references public.memberships (tenant_id, user_id) on delete set null (author),
  add constraint notes_notes_author_profile foreign key (author)
    references public.profiles on delete set null;

-- Files: likewise who added a file.
alter table public.files_files
  drop column uploaded_by,
  add column uploaded_by uuid default auth.uid(),
  add constraint files_files_uploaded_by_member foreign key (tenant_id, uploaded_by)
    references public.memberships (tenant_id, user_id) on delete set null (uploaded_by),
  add constraint files_files_uploaded_by_profile foreign key (uploaded_by)
    references public.profiles on delete set null;
