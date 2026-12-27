-- A user's own choice of the cards of a tenant's dashboard: their order, and which are hidden. A card is named by
-- its app's id, `/` and its own. No row: the dashboard's own order, every card shown.

create table public.dashboard_layouts (
  tenant_id uuid not null,
  user_id uuid not null,
  cards text[] not null default '{}' check (cardinality(cards) <= 200),
  hidden text[] not null default '{}' check (cardinality(hidden) <= 200),
  primary key (tenant_id, user_id),
  foreign key (tenant_id, user_id) references public.memberships on delete cascade
);

alter table public.dashboard_layouts enable row level security;

grant select, insert, update on public.dashboard_layouts to authenticated;

create policy "Users read their dashboard" on public.dashboard_layouts
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users make their dashboard" on public.dashboard_layouts
  for insert to authenticated with check (user_id = (select auth.uid()) and private.is_member(tenant_id));
create policy "Users change their dashboard" on public.dashboard_layouts
  for update to authenticated using (user_id = (select auth.uid()));
