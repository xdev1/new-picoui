-- Tenants ("workspaces" for the users): their members, the apps each has installed, and who runs the instance.

-- The users who run the instance: they register the apps of the catalog, and always may create tenants.
create table public.operators (
  user_id uuid primary key references auth.users on delete cascade
);

-- The instance's settings: one row.
create table public.instance_settings (
  id boolean primary key default true check (id),
  -- Whether every signed-in user may create a tenant.
  self_service boolean not null default true
);

insert into public.instance_settings default values;

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  -- Its part of the URL. Not one of the shell's own first segments.
  slug text not null unique check (
    slug ~ '^[a-z][a-z0-9-]*$' and slug not in ('desk', 'apps', 'assets', 'sample-apps', 'src', 'node_modules')
  ),
  name text not null check (name <> ''),
  created_at timestamptz not null default now()
);

create table public.memberships (
  tenant_id uuid not null references public.tenants on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  primary key (tenant_id, user_id)
);

-- The apps a tenant has installed. An app's own tables refer to a row here with `on delete cascade`: uninstalling
-- deletes the tenant's data of the app.
create table public.tenant_apps (
  tenant_id uuid not null references public.tenants on delete cascade,
  app_id text not null references public.apps on delete cascade,
  installed_at timestamptz not null default now(),
  primary key (tenant_id, app_id)
);

-- What the rules ask. In a schema of their own, which the API does not expose; with their owner's rights, so a rule
-- on `memberships` can ask for a membership.
create schema private;

create function private.is_operator() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.operators where user_id = (select auth.uid()));
$$;

create function private.is_member(tenant uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.memberships where tenant_id = tenant and user_id = (select auth.uid()));
$$;

create function private.is_admin(tenant uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.memberships where tenant_id = tenant and user_id = (select auth.uid()) and role = 'admin'
  );
$$;

grant usage on schema private to authenticated;
grant execute on all functions in schema private to authenticated;

alter table public.operators enable row level security;
alter table public.instance_settings enable row level security;
alter table public.tenants enable row level security;
alter table public.memberships enable row level security;
alter table public.tenant_apps enable row level security;

grant select on public.operators to authenticated;
grant select, update on public.instance_settings to authenticated;
grant select, update, delete on public.tenants to authenticated;
grant select, update, delete on public.memberships to authenticated;
grant select, insert, delete on public.tenant_apps to authenticated;

create policy "Users see whether they are operators" on public.operators
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Signed-in users read the settings" on public.instance_settings
  for select to authenticated using (true);
create policy "Operators change the settings" on public.instance_settings
  for update to authenticated using (private.is_operator());

-- A tenant and a membership are made by `create_tenant()` and `add_member()`.
create policy "Members and operators see a tenant" on public.tenants
  for select to authenticated using (private.is_member(id) or private.is_operator());
create policy "Administrators change their tenant" on public.tenants
  for update to authenticated using (private.is_admin(id));
create policy "Administrators and operators delete a tenant" on public.tenants
  for delete to authenticated using (private.is_admin(id) or private.is_operator());

create policy "Members see their tenant's memberships" on public.memberships
  for select to authenticated using (private.is_member(tenant_id));
create policy "Administrators change memberships" on public.memberships
  for update to authenticated using (private.is_admin(tenant_id));
create policy "Administrators remove members" on public.memberships
  for delete to authenticated using (private.is_admin(tenant_id));

create policy "Members see their tenant's apps" on public.tenant_apps
  for select to authenticated using (private.is_member(tenant_id));
create policy "Administrators install apps" on public.tenant_apps
  for insert to authenticated with check (private.is_admin(tenant_id));
create policy "Administrators uninstall apps" on public.tenant_apps
  for delete to authenticated using (private.is_admin(tenant_id));

-- The table `apps` is the catalog: what the operators registered.
drop policy "Signed-in users install apps" on public.apps;
drop policy "Signed-in users uninstall apps" on public.apps;

create policy "Operators register apps" on public.apps
  for insert to authenticated with check (private.is_operator());
create policy "Operators remove apps" on public.apps
  for delete to authenticated using (private.is_operator());

-- A new tenant, with who made it as its first administrator.
create function public.create_tenant(slug text, name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  tenant uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in.';
  end if;

  if not (private.is_operator() or (select self_service from public.instance_settings)) then
    raise exception 'Only operators create workspaces here.';
  end if;

  insert into public.tenants (slug, name) values (create_tenant.slug, create_tenant.name) returning id into tenant;
  insert into public.memberships (tenant_id, user_id, role) values (tenant, (select auth.uid()), 'admin');

  return tenant;
end;
$$;

-- A user with an account becomes a member of a tenant, by an administrator of it.
create function public.add_member(tenant uuid, email text) returns void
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

  insert into public.memberships (tenant_id, user_id) values (tenant, member) on conflict do nothing;
end;
$$;

-- A tenant's members with their email addresses, for its members.
create function public.tenant_members(tenant uuid) returns table (user_id uuid, email text, role text)
language sql stable security definer set search_path = '' as $$
  select memberships.user_id, users.email::text, memberships.role
  from public.memberships
  join auth.users on users.id = memberships.user_id
  where memberships.tenant_id = tenant and private.is_member(tenant)
  order by users.email;
$$;

revoke execute on function public.create_tenant, public.add_member, public.tenant_members from public, anon;
grant execute on function public.create_tenant, public.add_member, public.tenant_members to authenticated;
