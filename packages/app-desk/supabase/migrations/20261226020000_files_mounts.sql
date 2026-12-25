-- The app "Files": its mount points, storages outside the workspace's own that show as top folders.

create table public.files_mounts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  app_id text not null default 'files' check (app_id = 'files'),
  -- The top folder's name.
  name text not null check (name <> ''),
  -- What the gateway speaks to the storage.
  kind text not null default 'webdav' check (kind in ('webdav')),
  -- The storage's address: a WebDAV folder's URL.
  url text not null check (url <> ''),
  -- Who it signs in to its storage as; `''`: nobody.
  username text not null default '',
  unique (tenant_id, name),
  -- Only for a tenant that has the app installed, and gone when it is uninstalled.
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade
);

-- The password a mount signs in to its storage with. Without rules and grants for the users: only the gateway reads it,
-- with the service's key; it is written by `files_save_mount()`.
create table public.files_mount_secrets (
  mount_id uuid primary key references public.files_mounts on delete cascade,
  password text not null default ''
);

alter table public.files_mounts enable row level security;
alter table public.files_mount_secrets enable row level security;

revoke all on public.files_mount_secrets from anon, authenticated;
grant select on public.files_mount_secrets to service_role;

grant select, delete on public.files_mounts to authenticated;

create policy "The app's users see its mount points" on public.files_mounts
  for select to authenticated using (private.may_use_app(tenant_id, app_id));
create policy "Administrators delete mount points" on public.files_mounts
  for delete to authenticated using (private.is_admin(tenant_id));

-- A new mount point (`mount` null) or a changed one, by an administrator of its tenant. A null `password` keeps
-- the one there is. Returns the mount's id.
create function public.files_save_mount(
  tenant uuid,
  mount uuid,
  name text,
  url text,
  username text,
  password text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  saved uuid;
begin
  if not private.is_admin(tenant) then
    raise exception 'Only administrators set mount points.';
  end if;

  if mount is null then
    insert into public.files_mounts (tenant_id, name, url, username)
    values (tenant, files_save_mount.name, files_save_mount.url, files_save_mount.username)
    returning id into saved;
  else
    update public.files_mounts
    set name = files_save_mount.name, url = files_save_mount.url, username = files_save_mount.username
    where id = mount and tenant_id = tenant
    returning id into saved;

    if saved is null then
      raise exception 'There is no such mount point.';
    end if;
  end if;

  insert into public.files_mount_secrets (mount_id, password)
  values (saved, coalesce(files_save_mount.password, ''))
  on conflict (mount_id) do update set
    password = coalesce(files_save_mount.password, files_mount_secrets.password);

  return saved;
end;
$$;

revoke execute on function public.files_save_mount from public, anon;
grant execute on function public.files_save_mount to authenticated;
