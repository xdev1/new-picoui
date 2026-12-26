-- The app "World clock": the cities whose time a user looks at in a tenant, each user's own.
create table public.world_clock_cities (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  app_id text not null default 'world-clock' check (app_id = 'world-clock'),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  -- An IANA time zone (`Asia/Tokyo`); the app names the city by it.
  time_zone text not null check (time_zone <> ''),
  created_at timestamptz not null default now(),
  unique (tenant_id, user_id, time_zone),
  -- Only for a tenant that has the app installed, and gone when it is uninstalled.
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade
);

alter table public.world_clock_cities enable row level security;

grant select, insert, delete on public.world_clock_cities to authenticated;

create policy "Users read their own cities" on public.world_clock_cities
  for select to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));
create policy "Users add their own cities" on public.world_clock_cities
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));
create policy "Users remove their own cities" on public.world_clock_cities
  for delete to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));
