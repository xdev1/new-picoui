-- File contents for every app, kept by the shell; and the app "Files".

-- One bucket for all apps. An object's name is `<tenant id>/<app id>/<key>`: the shell makes it (`host.files`), an
-- app only names the key.
insert into storage.buckets (id, name, public) values ('apps', 'apps', false);

-- Whether the user may use the object of that name: a member of its tenant, which has its app installed. With
-- `cleaning`, also an administrator of the tenant without the app: who uninstalled it removes what it left.
create function private.may_use_app_file(object_name text, cleaning boolean) returns boolean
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

  if not private.is_member(tenant) then
    return false;
  end if;

  return exists (
    select from public.tenant_apps where tenant_apps.tenant_id = tenant and tenant_apps.app_id = parts[2]
  ) or (cleaning and private.is_admin(tenant));
end;
$$;

grant execute on function private.may_use_app_file to authenticated;

create policy "Members read their apps' files" on storage.objects
  for select to authenticated using (bucket_id = 'apps' and private.may_use_app_file(name, true));
create policy "Members add files to their apps" on storage.objects
  for insert to authenticated with check (bucket_id = 'apps' and private.may_use_app_file(name, false));
create policy "Members delete their apps' files" on storage.objects
  for delete to authenticated using (bucket_id = 'apps' and private.may_use_app_file(name, true));

-- The app "Files": a tenant's folders and files, which all its members read and write.
create table public.files_folders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  app_id text not null default 'files' check (app_id = 'files'),
  -- The folder it is in; none: at the top.
  parent uuid references public.files_folders on delete cascade,
  name text not null check (name <> ''),
  -- Only for a tenant that has the app installed, and gone when it is uninstalled.
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade
);

-- A file: what the app shows of it. Its content is the object of the key `id` in the app's files.
create table public.files_files (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  app_id text not null default 'files' check (app_id = 'files'),
  -- The folder it is in; none: at the top.
  folder uuid references public.files_folders on delete cascade,
  name text not null check (name <> ''),
  size bigint not null default 0,
  type text not null default '',
  -- The uploader's name as the app showed it then: the API gives no user's name.
  uploaded_by text not null default '',
  uploaded_at timestamptz not null default now(),
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade
);

create index files_folders_tenant on public.files_folders (tenant_id, parent);
create index files_files_tenant on public.files_files (tenant_id, folder);

alter table public.files_folders enable row level security;
alter table public.files_files enable row level security;

grant select, insert, update, delete on public.files_folders, public.files_files to authenticated;

create policy "Members read their tenant's folders" on public.files_folders
  for select to authenticated using (private.is_member(tenant_id));
create policy "Members make folders" on public.files_folders
  for insert to authenticated with check (private.is_member(tenant_id));
create policy "Members change their tenant's folders" on public.files_folders
  for update to authenticated using (private.is_member(tenant_id));
create policy "Members delete their tenant's folders" on public.files_folders
  for delete to authenticated using (private.is_member(tenant_id));

create policy "Members read their tenant's files" on public.files_files
  for select to authenticated using (private.is_member(tenant_id));
create policy "Members add files" on public.files_files
  for insert to authenticated with check (private.is_member(tenant_id));
create policy "Members change their tenant's files" on public.files_files
  for update to authenticated using (private.is_member(tenant_id));
create policy "Members delete their tenant's files" on public.files_files
  for delete to authenticated using (private.is_member(tenant_id));
