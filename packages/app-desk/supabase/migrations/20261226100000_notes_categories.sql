-- Notes: categories that nest, a trash, and each user's favorites.

-- A category of a tenant's notes.
create table public.notes_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  app_id text not null default 'notes' check (app_id = 'notes'),
  -- The category it is in; none: at the top. The app moves what is in a category up before it deletes it.
  parent uuid references public.notes_categories on delete set null,
  name text not null check (name <> ''),
  -- Only for a tenant that has the app installed, and gone when it is uninstalled.
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade
);

create index notes_categories_tenant on public.notes_categories (tenant_id, parent);

alter table public.notes_categories enable row level security;

grant select, insert, update, delete on public.notes_categories to authenticated;

create policy "The app's users read its categories" on public.notes_categories
  for select to authenticated using (private.may_use_app(tenant_id, app_id));
create policy "The app's users make categories" on public.notes_categories
  for insert to authenticated with check (private.may_use_app(tenant_id, app_id));
create policy "The app's users change its categories" on public.notes_categories
  for update to authenticated using (private.may_use_app(tenant_id, app_id));
create policy "The app's users delete its categories" on public.notes_categories
  for delete to authenticated using (private.may_use_app(tenant_id, app_id));

-- A note's category; none: at the top. In the trash since `deleted_at`; none: not deleted.
alter table public.notes_notes
  add column category uuid references public.notes_categories on delete set null,
  add column deleted_at timestamptz;

-- A user's favorite note. Each user's own, nobody else reads them.
create table public.notes_favorites (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  app_id text not null default 'notes' check (app_id = 'notes'),
  user_id uuid not null default auth.uid(),
  note uuid not null references public.notes_notes on delete cascade,
  unique (user_id, note),
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade,
  foreign key (tenant_id, user_id) references public.memberships (tenant_id, user_id) on delete cascade
);

create index notes_favorites_user on public.notes_favorites (tenant_id, user_id);

alter table public.notes_favorites enable row level security;

grant select, insert, delete on public.notes_favorites to authenticated;

create policy "Users read their favorite notes" on public.notes_favorites
  for select to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));
create policy "Users add their favorite notes" on public.notes_favorites
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));
create policy "Users remove their favorite notes" on public.notes_favorites
  for delete to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));
