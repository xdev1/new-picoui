-- How an instance is run: one tenant or many, and the apps of a catalog or a product's fixed ones.
alter table public.instance_settings
  -- `one`: the instance is one organization, with a single tenant.
  add column workspaces text not null default 'many' check (workspaces in ('one', 'many')),
  -- `bundle`: every registered app is installed in every tenant, and none is installed or uninstalled.
  add column apps text not null default 'catalog' check (apps in ('catalog', 'bundle'));

-- An instance with one tenant gets no second, and an instance with several does not become one with one.
create function private.keep_one_workspace() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select workspaces from public.instance_settings) = 'one' and (select count(*) from public.tenants) > 1 then
    if tg_table_name = 'tenants' then
      raise exception 'This instance has one workspace.';
    end if;

    raise exception 'This instance has more than one workspace.';
  end if;

  return null;
end;
$$;

create trigger keep_one_workspace after insert on public.tenants
  for each statement execute function private.keep_one_workspace();
create trigger keep_one_workspace after update of workspaces on public.instance_settings
  for each statement execute function private.keep_one_workspace();

-- With fixed apps, every registered app is installed in every tenant: after a new app, a new tenant, and when an
-- instance gets fixed apps. The installations stay rows, so who an app is for and every rule of an app's table work
-- as with a catalog.
create function private.install_fixed_apps() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select apps from public.instance_settings) = 'bundle' then
    insert into public.tenant_apps (tenant_id, app_id)
    select tenants.id, apps.id from public.tenants cross join public.apps
    on conflict do nothing;
  end if;

  return null;
end;
$$;

create trigger install_fixed_apps after insert on public.tenants
  for each statement execute function private.install_fixed_apps();
create trigger install_fixed_apps after insert on public.apps
  for each statement execute function private.install_fixed_apps();
create trigger install_fixed_apps after update of apps on public.instance_settings
  for each statement execute function private.install_fixed_apps();

-- Who creates a tenant: an operator; every signed-in user only in an instance with many tenants and self-service.
create or replace function public.create_tenant(
  slug text,
  name text,
  headline text default '',
  subheadline text default '',
  keep_apps_open boolean default true,
  language text default 'en',
  region text default 'language',
  time_zone text default ''
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  tenant uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in.';
  end if;

  if not (
    private.is_operator()
    or (select workspaces = 'many' and self_service from public.instance_settings)
  ) then
    raise exception 'Only operators create workspaces here.';
  end if;

  insert into public.tenants (slug, name, headline, subheadline, keep_apps_open, language, region, time_zone)
  values (
    create_tenant.slug,
    create_tenant.name,
    create_tenant.headline,
    create_tenant.subheadline,
    create_tenant.keep_apps_open,
    create_tenant.language,
    create_tenant.region,
    create_tenant.time_zone
  )
  returning id into tenant;

  insert into public.memberships (tenant_id, user_id, role) values (tenant, (select auth.uid()), 'admin');

  return tenant;
end;
$$;

-- Fixed apps are neither installed nor uninstalled.
create or replace function public.install_app(tenant uuid, app text) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  installed text[];
begin
  if not private.is_admin(tenant) then
    raise exception 'Only administrators install apps.';
  end if;

  if (select apps from public.instance_settings) = 'bundle' then
    raise exception 'The apps of this instance are fixed.';
  end if;

  with recursive needed (id) as (
    select app
    union
    select app_dependencies.depends_on
    from public.app_dependencies
    join needed on needed.id = app_dependencies.app_id
  ),
  added as (
    insert into public.tenant_apps (tenant_id, app_id)
    select tenant, id from needed
    on conflict do nothing
    returning app_id
  )
  select coalesce(array_agg(app_id), '{}') into installed from added;

  return installed;
end;
$$;

create or replace function public.uninstall_app(tenant uuid, app text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  dependents text;
begin
  if not private.is_admin(tenant) then
    raise exception 'Only administrators uninstall apps.';
  end if;

  if (select apps from public.instance_settings) = 'bundle' then
    raise exception 'The apps of this instance are fixed.';
  end if;

  select string_agg(apps.name, ', ' order by apps.name) into dependents
  from public.tenant_apps
  join public.app_dependencies on app_dependencies.app_id = tenant_apps.app_id
  join public.apps on apps.id = tenant_apps.app_id
  where tenant_apps.tenant_id = tenant and app_dependencies.depends_on = app;

  if dependents is not null then
    raise exception 'It is still needed by: %.', dependents;
  end if;

  delete from public.tenant_apps where tenant_id = tenant and app_id = app;
end;
$$;
