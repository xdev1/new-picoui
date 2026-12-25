-- Files: a second kind of mount point, a folder of Supabase Storage.

-- One bucket for all of them. An object's name is `<tenant id>/<the mount's folder>/<path>`; a mount's `url` is
-- that folder's name.
insert into storage.buckets (id, name, public) values ('files-mounts', 'files-mounts', false);

-- Whether the user may use the object of that name: who may use Files in its tenant.
create function private.may_use_files_mount_object(object_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  parts text[] := string_to_array(object_name, '/');
begin
  if array_length(parts, 1) < 3
    or parts[1] !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  then
    return false;
  end if;

  return private.may_use_app(parts[1]::uuid, 'files');
end;
$$;

grant execute on function private.may_use_files_mount_object to authenticated;

create policy "Files' users read its storage folders" on storage.objects
  for select to authenticated using (bucket_id = 'files-mounts' and private.may_use_files_mount_object(name));
create policy "Files' users add to its storage folders" on storage.objects
  for insert to authenticated with check (bucket_id = 'files-mounts' and private.may_use_files_mount_object(name));
-- Moving an object changes its name.
create policy "Files' users move in its storage folders" on storage.objects
  for update to authenticated
  using (bucket_id = 'files-mounts' and private.may_use_files_mount_object(name))
  with check (bucket_id = 'files-mounts' and private.may_use_files_mount_object(name));
create policy "Files' users delete in its storage folders" on storage.objects
  for delete to authenticated using (bucket_id = 'files-mounts' and private.may_use_files_mount_object(name));

alter table public.files_mounts drop constraint files_mounts_kind_check;
alter table public.files_mounts add constraint files_mounts_kind_check check (kind in ('webdav', 'supabase'));
-- A storage folder's name is one segment of an object's name.
alter table public.files_mounts add constraint files_mounts_folder_check
  check (kind <> 'supabase' or url ~ '^[A-Za-z0-9_-]+$');

drop function public.files_save_mount(uuid, uuid, text, text, text, text);

-- A new mount point (`mount` null) or a changed one, by an administrator of its tenant. A null `password` keeps
-- the one there is. Returns the mount's id.
create function public.files_save_mount(
  tenant uuid,
  mount uuid,
  name text,
  kind text,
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
    insert into public.files_mounts (tenant_id, name, kind, url, username)
    values (tenant, files_save_mount.name, files_save_mount.kind, files_save_mount.url, files_save_mount.username)
    returning id into saved;
  else
    update public.files_mounts
    set name = files_save_mount.name, kind = files_save_mount.kind, url = files_save_mount.url,
      username = files_save_mount.username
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
