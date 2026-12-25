-- Dependencies between apps: an app is installed with the apps it needs, and one that is needed is not uninstalled.

-- What an app of the catalog needs. Both are registered; a needed one is not removed from the catalog.
create table public.app_dependencies (
  app_id text not null references public.apps on delete cascade,
  depends_on text not null references public.apps on delete restrict,
  primary key (app_id, depends_on),
  check (app_id <> depends_on)
);

alter table public.app_dependencies enable row level security;

grant select on public.app_dependencies to authenticated;

create policy "Signed-in users read the dependencies" on public.app_dependencies
  for select to authenticated using (true);

-- An app and what it needs are registered as a whole, and a tenant's apps change only with their dependencies checked:
-- by the functions below, no longer by writing the tables.
drop policy "Operators register apps" on public.apps;
drop policy "Administrators install apps" on public.tenant_apps;
drop policy "Administrators uninstall apps" on public.tenant_apps;

revoke insert on public.apps from authenticated;
revoke insert, delete on public.tenant_apps from authenticated;

-- Registers an app in the catalog. What it needs is registered already, so no app can need itself by a detour.
create function public.register_app(
  id text,
  name text,
  description text,
  icon text,
  module text,
  dependencies text[]
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  missing text;
begin
  if not private.is_operator() then
    raise exception 'Only operators register apps.';
  end if;

  select string_agg(needed, ', ') into missing
  from unnest(dependencies) as needed
  where not exists (select from public.apps where apps.id = needed);

  if missing is not null then
    raise exception 'It needs apps that are not registered: %.', missing;
  end if;

  insert into public.apps (id, name, description, icon, module)
  values (register_app.id, register_app.name, register_app.description, register_app.icon, register_app.module);

  insert into public.app_dependencies (app_id, depends_on)
  select distinct register_app.id, needed from unnest(dependencies) as needed;
end;
$$;

-- Installs an app for a tenant, with every app it needs that the tenant does not have yet. Returns what was installed.
create function public.install_app(tenant uuid, app text) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  installed text[];
begin
  if not private.is_admin(tenant) then
    raise exception 'Only administrators install apps.';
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

-- Uninstalls an app for a tenant, with the tenant's data of it. Not while an installed app needs it.
create function public.uninstall_app(tenant uuid, app text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  dependents text;
begin
  if not private.is_admin(tenant) then
    raise exception 'Only administrators uninstall apps.';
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

revoke execute on function public.register_app, public.install_app, public.uninstall_app from public, anon;
grant execute on function public.register_app, public.install_app, public.uninstall_app to authenticated;
