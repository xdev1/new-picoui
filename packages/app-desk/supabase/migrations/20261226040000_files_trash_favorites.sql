-- Files: a trash, and each user's favorites.

-- In the trash since then; none: not deleted. A folder in the trash takes along what is in it, which keeps its
-- own mark as it was.
alter table public.files_folders add column deleted_at timestamptz;
alter table public.files_files add column deleted_at timestamptz;

-- A user's favorite: a file or a folder of the tenant. Each user's own, nobody else reads them.
create table public.files_favorites (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  app_id text not null default 'files' check (app_id = 'files'),
  user_id uuid not null default auth.uid(),
  file uuid references public.files_files on delete cascade,
  folder uuid references public.files_folders on delete cascade,
  check ((file is null) <> (folder is null)),
  unique (user_id, file),
  unique (user_id, folder),
  -- Only for a tenant that has the app installed, and gone when it is uninstalled.
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade,
  foreign key (tenant_id, user_id) references public.memberships (tenant_id, user_id) on delete cascade
);

create index files_favorites_user on public.files_favorites (tenant_id, user_id);

alter table public.files_favorites enable row level security;

grant select, insert, delete on public.files_favorites to authenticated;

create policy "Users read their favorites" on public.files_favorites
  for select to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));
create policy "Users add their favorites" on public.files_favorites
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));
create policy "Users remove their favorites" on public.files_favorites
  for delete to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));
