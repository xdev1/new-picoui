-- More of a user's own: the text size, the formats' region and time zone, where the shell starts, a default tenant;
-- a picture of the profile; leaving a tenant.

alter table public.user_settings
  add column text_size text not null default 'normal',
  -- `language`: the formats of the language; else a locale.
  add column region text not null default 'language',
  -- An IANA time zone; `''`: the browser's.
  add column time_zone text not null default '',
  add column start text not null default 'workspaces',
  add column default_tenant uuid references public.tenants on delete set null,
  -- Where the user was last in a tenant, for `start` = `last`.
  add column last_path text not null default '';

-- The profiles' pictures. Public: who has a picture's URL sees it, as every name shown would else need a signed one;
-- a user writes only the folder of their own id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

create policy "Users read their own pictures" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users add their own pictures" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete their own pictures" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- A tenant's members, now with their pictures.
drop function public.tenant_members;

create function public.tenant_members(tenant uuid)
returns table (user_id uuid, name text, picture text, email text, role text, removed boolean)
language sql stable security definer set search_path = '' as $$
  select
    memberships.user_id, profiles.name, profiles.picture, users.email::text, memberships.role,
    memberships.removed_at is not null
  from public.memberships
  join auth.users on users.id = memberships.user_id
  join public.profiles on profiles.user_id = memberships.user_id
  where memberships.tenant_id = tenant and private.is_member(tenant)
  order by memberships.removed_at is not null, users.email;
$$;

-- A member leaves a tenant: a former member then, as if removed. Not its only administrator.
create function public.leave_tenant(tenant uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_member(tenant) then
    raise exception 'You are no member of this workspace.';
  end if;

  if private.is_admin(tenant) and not exists (
    select from public.memberships
    where tenant_id = tenant and role = 'admin' and removed_at is null and user_id <> (select auth.uid())
  ) then
    raise exception 'You are its only administrator. Make somebody else one first.';
  end if;

  update public.memberships set removed_at = now(), role = 'member'
  where tenant_id = tenant and user_id = (select auth.uid());
end;
$$;

revoke execute on function public.tenant_members, public.leave_tenant from public, anon;
grant execute on function public.tenant_members, public.leave_tenant to authenticated;
