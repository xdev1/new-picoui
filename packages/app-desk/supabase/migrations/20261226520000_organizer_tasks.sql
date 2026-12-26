-- The app "Organizer": the tasks of a user's calendars, each user's own.
create table public.organizer_tasks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  app_id text not null default 'organizer' check (app_id = 'organizer'),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  -- Gone with its calendar, whose color it has.
  calendar_id uuid not null references public.organizer_calendars on delete cascade,
  title text not null check (title <> ''),
  priority text not null default 'normal' check (priority in ('high', 'normal', 'low')),
  -- The day it is due; null: none.
  due date,
  -- How much of it is done, in percent; 100: done.
  progress integer not null default 0 check (progress between 0 and 100),
  created_at timestamptz not null default now(),
  -- Only for a tenant that has the app installed, and gone when it is uninstalled.
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade
);

create index organizer_tasks_calendar on public.organizer_tasks (calendar_id);

alter table public.organizer_tasks enable row level security;

grant select, insert, update, delete on public.organizer_tasks to authenticated;

-- A task is put only into a calendar the user reads, so one of their own.
create policy "Users keep their own tasks" on public.organizer_tasks
  for all to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id))
  with check (
    user_id = (select auth.uid())
    and private.may_use_app(tenant_id, app_id)
    and exists (select from public.organizer_calendars where id = calendar_id)
  );
