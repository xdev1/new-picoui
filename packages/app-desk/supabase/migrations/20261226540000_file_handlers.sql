-- The kinds of files an app opens (its manifest's `fileHandlers`: a list of `{ extensions, label }`), kept with the
-- app: the shell knows them without loading the module.
alter table public.apps add column file_handlers jsonb not null default '[]';

drop function public.register_app(text, text, text, text, text, text[], boolean);

-- Registers an app in the catalog. What it needs is registered already, so no app can need itself by a detour.
create function public.register_app(
  id text,
  name text,
  description text,
  icon text,
  module text,
  dependencies text[],
  admin boolean default false,
  file_handlers jsonb default '[]'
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

  insert into public.apps (id, name, description, icon, module, admin, file_handlers)
  values (
    register_app.id, register_app.name, register_app.description, register_app.icon, register_app.module,
    register_app.admin, register_app.file_handlers
  );

  insert into public.app_dependencies (app_id, depends_on)
  select distinct register_app.id, needed from unnest(dependencies) as needed;
end;
$$;

revoke execute on function public.register_app from public, anon;
grant execute on function public.register_app to authenticated;
