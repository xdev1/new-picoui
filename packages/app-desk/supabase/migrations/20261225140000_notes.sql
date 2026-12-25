-- The app "Notes": a tenant's notes, which all its members read and write.
create table public.notes_notes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  app_id text not null default 'notes' check (app_id = 'notes'),
  author uuid default auth.uid() references auth.users on delete set null,
  -- The author's name as the app showed it when the note was made: the API gives no user's name.
  author_name text not null default '',
  title text not null default '',
  text text not null default '',
  updated_at timestamptz not null default now(),
  -- Only for a tenant that has the app installed, and gone when it is uninstalled.
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade
);

create index notes_notes_tenant on public.notes_notes (tenant_id, updated_at desc);

alter table public.notes_notes enable row level security;

grant select, insert, update, delete on public.notes_notes to authenticated;

create policy "Members read their tenant's notes" on public.notes_notes
  for select to authenticated using (private.is_member(tenant_id));
create policy "Members write notes" on public.notes_notes
  for insert to authenticated with check (private.is_member(tenant_id));
create policy "Members change their tenant's notes" on public.notes_notes
  for update to authenticated using (private.is_member(tenant_id));
create policy "Members delete their tenant's notes" on public.notes_notes
  for delete to authenticated using (private.is_member(tenant_id));
