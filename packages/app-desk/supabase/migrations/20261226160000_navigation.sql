-- A tenant's navigation: where each installed app is in the top bar, in the bar's order. An array of
-- { "app": id, "group": the menu's name or '', "folder": the folder's name or '' }, written by the tenant's
-- administrators. The shell reads it leniently: an app not named comes last, directly in the bar; an entry of an
-- app that is not installed counts for nothing.
alter table public.tenants
  add column navigation jsonb not null default '[]' check (jsonb_typeof(navigation) = 'array');

-- The apps a user pinned in a tenant: entries of their own at the start of that user's bar, in this order.
create table public.navigation_pins (
  tenant_id uuid not null,
  user_id uuid not null,
  apps text[] not null default '{}' check (cardinality(apps) <= 50),
  primary key (tenant_id, user_id),
  foreign key (tenant_id, user_id) references public.memberships on delete cascade
);

alter table public.navigation_pins enable row level security;

grant select, insert, update on public.navigation_pins to authenticated;

create policy "Users read their pins" on public.navigation_pins
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users make their pins" on public.navigation_pins
  for insert to authenticated with check (user_id = (select auth.uid()) and private.is_member(tenant_id));
create policy "Users change their pins" on public.navigation_pins
  for update to authenticated using (user_id = (select auth.uid()));
