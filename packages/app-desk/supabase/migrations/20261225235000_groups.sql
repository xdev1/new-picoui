-- A tenant's groups of members, and which of them an installed app is for.

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants on delete cascade,
  name text not null check (name <> ''),
  unique (tenant_id, name),
  -- For the references that keep a group's members and apps in its tenant.
  unique (tenant_id, id)
);

create table public.group_members (
  tenant_id uuid not null,
  group_id uuid not null,
  user_id uuid not null,
  primary key (group_id, user_id),
  foreign key (tenant_id, group_id) references public.groups (tenant_id, id) on delete cascade,
  foreign key (tenant_id, user_id) references public.memberships on delete cascade
);

-- Whether an installed app is only for the groups of `tenant_app_groups` (and the administrators); else for every
-- member. A flag of its own: an app whose last group is deleted stays closed.
alter table public.tenant_apps add column restricted boolean not null default false;

create table public.tenant_app_groups (
  tenant_id uuid not null,
  app_id text not null,
  group_id uuid not null,
  primary key (tenant_id, app_id, group_id),
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade,
  foreign key (tenant_id, group_id) references public.groups (tenant_id, id) on delete cascade
);

-- A former member is in no group: added again, they start without any.
create function private.leave_groups() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.group_members where tenant_id = new.tenant_id and user_id = new.user_id;

  return new;
end;
$$;

create trigger leave_groups after update of removed_at on public.memberships
  for each row when (new.removed_at is not null) execute function private.leave_groups();

-- Whether the user may use an app of a tenant, which every rule of an app's table asks: a member of the tenant,
-- which has the app installed; a restricted app only for an administrator and the members of its groups.
create function private.may_use_app(tenant uuid, app text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_member(tenant) and exists (
    select from public.tenant_apps
    where tenant_apps.tenant_id = tenant and tenant_apps.app_id = app and (
      not tenant_apps.restricted
      or private.is_admin(tenant)
      or exists (
        select from public.tenant_app_groups
        join public.group_members using (tenant_id, group_id)
        where tenant_app_groups.tenant_id = tenant
          and tenant_app_groups.app_id = app
          and group_members.user_id = (select auth.uid())
      )
    )
  );
$$;

grant execute on function private.may_use_app to authenticated;

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.tenant_app_groups enable row level security;

grant select, insert, update, delete on public.groups to authenticated;
grant select, insert, delete on public.group_members to authenticated;
grant select on public.tenant_app_groups to authenticated;

create policy "Members see their tenant's groups" on public.groups
  for select to authenticated using (private.is_member(tenant_id));
create policy "Administrators make groups" on public.groups
  for insert to authenticated with check (private.is_admin(tenant_id));
create policy "Administrators change groups" on public.groups
  for update to authenticated using (private.is_admin(tenant_id));
create policy "Administrators delete groups" on public.groups
  for delete to authenticated using (private.is_admin(tenant_id));

create policy "Members see who is in their tenant's groups" on public.group_members
  for select to authenticated using (private.is_member(tenant_id));
create policy "Administrators put members into groups" on public.group_members
  for insert to authenticated with check (private.is_admin(tenant_id));
create policy "Administrators take members out of groups" on public.group_members
  for delete to authenticated using (private.is_admin(tenant_id));

create policy "Members see which groups their tenant's apps are for" on public.tenant_app_groups
  for select to authenticated using (private.is_member(tenant_id));

-- A member sees the apps they may use, so the shell offers no other.
drop policy "Members see their tenant's apps" on public.tenant_apps;
create policy "Members see the apps they may use" on public.tenant_apps
  for select to authenticated using (private.may_use_app(tenant_id, app_id));

-- Who an installed app is for: every member, or only the given groups.
create function public.set_app_access(tenant uuid, app text, restricted boolean, groups uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin(tenant) then
    raise exception 'Only administrators say who an app is for.';
  end if;

  update public.tenant_apps set restricted = set_app_access.restricted
  where tenant_id = tenant and app_id = app;

  if not found then
    raise exception 'The app is not installed.';
  end if;

  delete from public.tenant_app_groups where tenant_id = tenant and app_id = app;

  if set_app_access.restricted then
    insert into public.tenant_app_groups (tenant_id, app_id, group_id)
    select distinct tenant, app, group_id from unnest(groups) as group_id;
  end if;
end;
$$;

revoke execute on function public.set_app_access from public, anon;
grant execute on function public.set_app_access to authenticated;

-- The apps' file contents: for who may use the app.
create or replace function private.may_use_app_file(object_name text, cleaning boolean) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  parts text[] := string_to_array(object_name, '/');
  tenant uuid;
begin
  if array_length(parts, 1) <> 3
    or parts[1] !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  then
    return false;
  end if;

  tenant := parts[1]::uuid;

  return private.may_use_app(tenant, parts[2]) or (
    cleaning
    and private.is_admin(tenant)
    and not exists (
      select from public.tenant_apps where tenant_apps.tenant_id = tenant and tenant_apps.app_id = parts[2]
    )
  );
end;
$$;

-- The apps' tables: for who may use the app, no longer for every member.
drop policy "Members read their tenant's notes" on public.notes_notes;
drop policy "Members write notes" on public.notes_notes;
drop policy "Members change their tenant's notes" on public.notes_notes;
drop policy "Members delete their tenant's notes" on public.notes_notes;

create policy "The app's users read its notes" on public.notes_notes
  for select to authenticated using (private.may_use_app(tenant_id, app_id));
create policy "The app's users write notes" on public.notes_notes
  for insert to authenticated with check (private.may_use_app(tenant_id, app_id));
create policy "The app's users change its notes" on public.notes_notes
  for update to authenticated using (private.may_use_app(tenant_id, app_id));
create policy "The app's users delete its notes" on public.notes_notes
  for delete to authenticated using (private.may_use_app(tenant_id, app_id));

drop policy "Members read their tenant's folders" on public.files_folders;
drop policy "Members make folders" on public.files_folders;
drop policy "Members change their tenant's folders" on public.files_folders;
drop policy "Members delete their tenant's folders" on public.files_folders;

create policy "The app's users read its folders" on public.files_folders
  for select to authenticated using (private.may_use_app(tenant_id, app_id));
create policy "The app's users make folders" on public.files_folders
  for insert to authenticated with check (private.may_use_app(tenant_id, app_id));
create policy "The app's users change its folders" on public.files_folders
  for update to authenticated using (private.may_use_app(tenant_id, app_id));
create policy "The app's users delete its folders" on public.files_folders
  for delete to authenticated using (private.may_use_app(tenant_id, app_id));

drop policy "Members read their tenant's files" on public.files_files;
drop policy "Members add files" on public.files_files;
drop policy "Members change their tenant's files" on public.files_files;
drop policy "Members delete their tenant's files" on public.files_files;

create policy "The app's users read its files" on public.files_files
  for select to authenticated using (private.may_use_app(tenant_id, app_id));
create policy "The app's users add files" on public.files_files
  for insert to authenticated with check (private.may_use_app(tenant_id, app_id));
create policy "The app's users change its files" on public.files_files
  for update to authenticated using (private.may_use_app(tenant_id, app_id));
create policy "The app's users delete its files" on public.files_files
  for delete to authenticated using (private.may_use_app(tenant_id, app_id));
