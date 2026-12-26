-- The app "Organizer": a user's address books with their contacts and calendars with their events in a tenant,
-- each user's own.
create table public.organizer_address_books (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  app_id text not null default 'organizer' check (app_id = 'organizer'),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (name <> ''),
  created_at timestamptz not null default now(),
  -- A user's books differ by their names; so the first one, made when there is none, is made once.
  unique (tenant_id, user_id, name),
  -- Only for a tenant that has the app installed, and gone when it is uninstalled.
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade
);

create table public.organizer_contacts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  app_id text not null default 'organizer' check (app_id = 'organizer'),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  -- Gone with its address book.
  book_id uuid not null references public.organizer_address_books on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  company text,
  role text,
  -- Each a list of `{ "label": "Work", "value": "…" }`.
  emails jsonb not null default '[]' check (jsonb_typeof(emails) = 'array'),
  phones jsonb not null default '[]' check (jsonb_typeof(phones) = 'array'),
  -- The lines of the address.
  address text[],
  birthday date,
  note text,
  created_at timestamptz not null default now(),
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade
);

create table public.organizer_calendars (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  app_id text not null default 'organizer' check (app_id = 'organizer'),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (name <> ''),
  -- A CSS color, which its events have.
  color text not null check (color <> '' and length(color) <= 100),
  created_at timestamptz not null default now(),
  -- A user's calendars differ by their names, like the books.
  unique (tenant_id, user_id, name),
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade
);

create table public.organizer_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  app_id text not null default 'organizer' check (app_id = 'organizer'),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  -- Gone with its calendar.
  calendar_id uuid not null references public.organizer_calendars on delete cascade,
  title text not null check (title <> ''),
  -- As the app's calendar reads them, texts: a day (`2026-12-23`, whole days) or a time on the clock, without a
  -- zone (`2026-12-23T14:30`). `ends` is of the same kind: the last day, or the time it ends; null: one day, one hour.
  starts text not null check (starts ~ '^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?)?$'),
  ends text check (ends ~ '^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?)?$'),
  description text,
  created_at timestamptz not null default now(),
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade
);

create index organizer_contacts_book on public.organizer_contacts (book_id);
create index organizer_events_calendar on public.organizer_events (calendar_id);

alter table public.organizer_address_books enable row level security;
alter table public.organizer_contacts enable row level security;
alter table public.organizer_calendars enable row level security;
alter table public.organizer_events enable row level security;

grant select, insert, update, delete on
  public.organizer_address_books, public.organizer_contacts, public.organizer_calendars, public.organizer_events
  to authenticated;

create policy "Users keep their own address books" on public.organizer_address_books
  for all to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id))
  with check (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));

-- A contact is put only into a book the user reads, so one of their own.
create policy "Users keep their own contacts" on public.organizer_contacts
  for all to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id))
  with check (
    user_id = (select auth.uid())
    and private.may_use_app(tenant_id, app_id)
    and exists (select from public.organizer_address_books where id = book_id)
  );

create policy "Users keep their own calendars" on public.organizer_calendars
  for all to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id))
  with check (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));

-- An event is put only into a calendar the user reads, so one of their own.
create policy "Users keep their own events" on public.organizer_events
  for all to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id))
  with check (
    user_id = (select auth.uid())
    and private.may_use_app(tenant_id, app_id)
    and exists (select from public.organizer_calendars where id = calendar_id)
  );
