-- The apps' events: what happened in a tenant, published by an app. Read by other apps (live), by the dashboard's
-- activity, and by the bell of the users an event is addressed to.

create table public.events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  -- The app that published it.
  app_id text not null,
  -- The app's name for what happened (`note-changed`); other apps know an event as `<app id>.<type>`.
  type text not null check (type ~ '^[a-z][a-z0-9-]*$'),
  -- What happened, as a sentence without its subject: `changed the note "Launch plan"`.
  text text not null default '',
  -- What a subscribing app needs of it: the app's own.
  data jsonb not null default '{}',
  -- Who did it; none: the account is gone.
  actor uuid default auth.uid() references public.profiles (user_id) on delete set null,
  created_at timestamptz not null default now(),
  -- Only for a tenant that has the app installed, and gone when it is uninstalled.
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade
);

create index events_tenant on public.events (tenant_id, created_at desc);

-- The users an event is addressed to: it shows in their bell, unread until `read_at`.
create table public.event_recipients (
  event_id uuid not null references public.events on delete cascade,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create index event_recipients_user on public.event_recipients (user_id, created_at desc);

alter table public.events enable row level security;
alter table public.event_recipients enable row level security;

grant select, insert on public.events to authenticated;
grant select, insert on public.event_recipients to authenticated;
grant update (read_at) on public.event_recipients to authenticated;

create policy "The app's users read its events" on public.events
  for select to authenticated using (private.may_use_app(tenant_id, app_id));
create policy "The app's users publish its events" on public.events
  for insert to authenticated
  with check (actor = (select auth.uid()) and private.may_use_app(tenant_id, app_id));

create policy "Users read what is addressed to them" on public.event_recipients
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users mark what is addressed to them as read" on public.event_recipients
  for update to authenticated using (user_id = (select auth.uid()));
-- Who published an event addresses it, to members of its tenant only.
create policy "Publishers address their events" on public.event_recipients
  for insert to authenticated
  with check (exists (
    select from public.events
    join public.memberships using (tenant_id)
    where events.id = event_id
      and events.actor = (select auth.uid())
      and memberships.user_id = event_recipients.user_id
      and memberships.removed_at is null
  ));

-- Supabase Realtime pushes new rows to the browsers; the rules above apply there too.
alter publication supabase_realtime add table public.events, public.event_recipients;
