-- The installed apps: what the shell shows of an app before it is loaded, and the URL of its module.
create table public.apps (
  id text primary key check (id ~ '^[a-z][a-z0-9-]*$'),
  name text not null,
  description text not null default '',
  icon text not null default '',
  module text not null,
  installed_at timestamptz not null default now()
);

alter table public.apps enable row level security;

grant select, insert, delete on public.apps to authenticated;

-- Phase 1 has no groups yet: every signed-in user installs and uninstalls.
create policy "Signed-in users read the apps" on public.apps for select to authenticated using (true);
create policy "Signed-in users install apps" on public.apps for insert to authenticated with check (true);
create policy "Signed-in users uninstall apps" on public.apps for delete to authenticated using (true);
