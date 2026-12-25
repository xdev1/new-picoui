-- Whether an app's module exports `admin`, its element for a tenant's administration: the shell knows it without
-- loading the module.
alter table public.apps add column admin boolean not null default false;

drop function public.register_app(text, text, text, text, text, text[]);

-- Registers an app in the catalog. What it needs is registered already, so no app can need itself by a detour.
create function public.register_app(
  id text,
  name text,
  description text,
  icon text,
  module text,
  dependencies text[],
  admin boolean default false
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

  insert into public.apps (id, name, description, icon, module, admin)
  values (
    register_app.id, register_app.name, register_app.description, register_app.icon, register_app.module,
    register_app.admin
  );

  insert into public.app_dependencies (app_id, depends_on)
  select distinct register_app.id, needed from unnest(dependencies) as needed;
end;
$$;

revoke execute on function public.register_app from public, anon;
grant execute on function public.register_app to authenticated;
