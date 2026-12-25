-- The app "Chat": text messages between a tenant's members, in channels and between two of them.

-- A place of messages. `public`: every user of the app reads it and may join. `private`: only its members know of
-- it. `direct`: two members' own, found by `direct_key`.
create table public.chat_channels (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  app_id text not null default 'chat' check (app_id = 'chat'),
  kind text not null check (kind in ('public', 'private', 'direct')),
  -- A direct one has none: each of the two reads the other's name.
  name text not null default '' check (char_length(name) <= 80),
  topic text not null default '' check (char_length(topic) <= 250),
  -- The two members' ids, the smaller first, with a colon between them: one direct channel per pair.
  direct_key text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  check ((kind = 'direct') = (direct_key is not null)),
  check (kind = 'direct' or name <> ''),
  -- What the members and the messages refer to, so each is in its channel's tenant.
  unique (id, tenant_id),
  unique (tenant_id, direct_key),
  -- Only for a tenant that has the app installed, and gone when it is uninstalled.
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade,
  foreign key (tenant_id, created_by) references public.memberships (tenant_id, user_id)
    on delete set null (created_by)
);

-- A channel's name once per tenant, whatever its case.
create unique index chat_channels_name on public.chat_channels (tenant_id, lower(name)) where kind <> 'direct';

-- Who is in a channel, and up to when they read it.
create table public.chat_members (
  channel uuid not null,
  tenant_id uuid not null,
  app_id text not null default 'chat' check (app_id = 'chat'),
  user_id uuid not null default auth.uid(),
  -- The messages after it are unread.
  last_read_at timestamptz not null default now(),
  joined_at timestamptz not null default now(),
  primary key (channel, user_id),
  foreign key (channel, tenant_id) references public.chat_channels (id, tenant_id) on delete cascade,
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade,
  foreign key (tenant_id, user_id) references public.memberships (tenant_id, user_id) on delete cascade,
  foreign key (user_id) references public.profiles on delete cascade
);

create index chat_members_user on public.chat_members (tenant_id, user_id);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  channel uuid not null,
  tenant_id uuid not null,
  app_id text not null default 'chat' check (app_id = 'chat'),
  -- Who wrote it; none: the account is gone.
  author uuid default auth.uid(),
  body text not null check (char_length(body) <= 4000),
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  -- Deleted by its author then: the row stays without its text, so the browsers that show it hear of it.
  deleted_at timestamptz,
  check (deleted_at is not null or body <> ''),
  foreign key (channel, tenant_id) references public.chat_channels (id, tenant_id) on delete cascade,
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade,
  foreign key (tenant_id, author) references public.memberships (tenant_id, user_id) on delete set null (author),
  foreign key (author) references public.profiles on delete set null
);

create index chat_messages_channel on public.chat_messages (channel, created_at desc);

-- What the rules ask. With their owner's rights: a rule on the members cannot ask the members itself.

create function private.chat_is_in(channel uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.chat_members
    where chat_members.channel = chat_is_in.channel and chat_members.user_id = (select auth.uid())
  );
$$;

-- Whether the user reads a channel: a public one of an app they may use, any other as its member.
create function private.chat_may_read(channel uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.chat_channels
    where chat_channels.id = chat_may_read.channel
      and private.may_use_app(chat_channels.tenant_id, chat_channels.app_id)
      and (chat_channels.kind = 'public' or private.chat_is_in(chat_channels.id))
  );
$$;

-- Whether the user may put a member of the tenant into a channel: themselves into a public one, anybody into a
-- channel they are in. Never into a direct one.
create function private.chat_may_add(channel uuid, member uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.chat_channels
    join public.memberships
      on memberships.tenant_id = chat_channels.tenant_id
      and memberships.user_id = chat_may_add.member
      and memberships.removed_at is null
    where chat_channels.id = chat_may_add.channel
      and private.may_use_app(chat_channels.tenant_id, chat_channels.app_id)
      and (
        (chat_channels.kind = 'public' and chat_may_add.member = (select auth.uid()))
        or (chat_channels.kind <> 'direct' and private.chat_is_in(chat_channels.id))
      )
  );
$$;

grant execute on function private.chat_is_in, private.chat_may_read, private.chat_may_add to authenticated;

alter table public.chat_channels enable row level security;
alter table public.chat_members enable row level security;
alter table public.chat_messages enable row level security;

-- A channel is made by `chat_create_channel()` and `chat_open_direct()` only: with its first members.
grant select, delete on public.chat_channels to authenticated;
grant update (name, topic) on public.chat_channels to authenticated;
grant select, insert, delete on public.chat_members to authenticated;
grant update (last_read_at) on public.chat_members to authenticated;
grant select, insert on public.chat_messages to authenticated;
grant update (body, deleted_at) on public.chat_messages to authenticated;

create policy "The app's users read the public channels and their own" on public.chat_channels
  for select to authenticated
  using (private.may_use_app(tenant_id, app_id) and (kind = 'public' or private.chat_is_in(id)));
create policy "Members rename their channels" on public.chat_channels
  for update to authenticated
  using (private.may_use_app(tenant_id, app_id) and kind <> 'direct' and private.chat_is_in(id));
create policy "Who made a channel and the administrators delete it" on public.chat_channels
  for delete to authenticated
  using (
    private.may_use_app(tenant_id, app_id)
    and kind <> 'direct'
    and (created_by = (select auth.uid()) or private.is_admin(tenant_id))
  );

create policy "Who reads a channel sees its members" on public.chat_members
  for select to authenticated using (private.chat_may_read(channel));
create policy "Users join public channels, members add members" on public.chat_members
  for insert to authenticated with check (private.chat_may_add(channel, user_id));
create policy "Members say up to when they read" on public.chat_members
  for update to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));
create policy "Members leave their channels" on public.chat_members
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    and private.may_use_app(tenant_id, app_id)
    and exists (select from public.chat_channels where chat_channels.id = channel and chat_channels.kind <> 'direct')
  );

create policy "Who reads a channel reads its messages" on public.chat_messages
  for select to authenticated using (private.chat_may_read(channel));
create policy "Members write messages" on public.chat_messages
  for insert to authenticated
  with check (
    author = (select auth.uid()) and private.may_use_app(tenant_id, app_id) and private.chat_is_in(channel)
  );
create policy "Authors change their messages" on public.chat_messages
  for update to authenticated
  using (author = (select auth.uid()) and private.may_use_app(tenant_id, app_id));

-- A changed message says so; a deleted one loses its text, and stays deleted.
create function private.chat_message_changed() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.deleted_at is not null then
    raise exception 'The message was deleted.';
  end if;

  if new.deleted_at is not null then
    new.deleted_at := now();
    new.body := '';
  elsif new.body is distinct from old.body then
    new.edited_at := now();
  end if;

  return new;
end;
$$;

create trigger chat_message_changed before update on public.chat_messages
  for each row execute function private.chat_message_changed();

-- A private channel that its last member left is gone: nobody could reach it.
create function private.chat_drop_empty_channel() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.chat_channels
  where id = old.channel
    and kind = 'private'
    and not exists (select from public.chat_members where chat_members.channel = old.channel);

  return old;
end;
$$;

create trigger chat_drop_empty_channel after delete on public.chat_members
  for each row execute function private.chat_drop_empty_channel();

-- A new channel with the user and the given members of the tenant in it; its id.
create function public.chat_create_channel(tenant uuid, name text, topic text, private boolean, members uuid[])
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  channel uuid;
begin
  if not private.may_use_app(tenant, 'chat') then
    raise exception 'Chat is not for you in this workspace.';
  end if;

  insert into public.chat_channels (tenant_id, kind, name, topic)
  values (
    tenant,
    case when chat_create_channel.private then 'private' else 'public' end,
    btrim(chat_create_channel.name),
    btrim(chat_create_channel.topic)
  )
  returning id into channel;

  insert into public.chat_members (channel, tenant_id, user_id)
  select channel, tenant, memberships.user_id
  from public.memberships
  where memberships.tenant_id = tenant
    and memberships.removed_at is null
    and (memberships.user_id = (select auth.uid()) or memberships.user_id = any (members));

  return channel;
exception
  when unique_violation then
    raise exception 'A channel of this name exists already.';
end;
$$;

-- The direct channel of the user and another member of the tenant, made when there is none; its id.
create function public.chat_open_direct(tenant uuid, other uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  key text := least(me::text, other::text) || ':' || greatest(me::text, other::text);
  channel uuid;
begin
  if not private.may_use_app(tenant, 'chat') then
    raise exception 'Chat is not for you in this workspace.';
  end if;

  if other = me then
    raise exception 'A direct message needs somebody else.';
  end if;

  if not exists (
    select from public.memberships where tenant_id = tenant and user_id = other and removed_at is null
  ) then
    raise exception 'Not a member of this workspace.';
  end if;

  insert into public.chat_channels (tenant_id, kind, direct_key) values (tenant, 'direct', key)
  on conflict (tenant_id, direct_key) do nothing
  returning id into channel;

  if channel is null then
    select id into channel from public.chat_channels where tenant_id = tenant and direct_key = key;
  else
    insert into public.chat_members (channel, tenant_id, user_id) values (channel, tenant, me), (channel, tenant, other);
  end if;

  return channel;
end;
$$;

-- The user's channels of a tenant with unread messages, each with their number.
create function public.chat_unread(tenant uuid) returns table (channel uuid, unread bigint)
language sql stable set search_path = '' as $$
  select chat_members.channel, count(*)
  from public.chat_members
  join public.chat_messages on chat_messages.channel = chat_members.channel
  where chat_members.tenant_id = tenant
    and chat_members.user_id = (select auth.uid())
    and chat_messages.created_at > chat_members.last_read_at
    and chat_messages.deleted_at is null
    and chat_messages.author is distinct from (select auth.uid())
  group by chat_members.channel;
$$;

-- The user read a channel up to now, by the database's clock.
create function public.chat_mark_read(channel uuid) returns void
language sql set search_path = '' as $$
  update public.chat_members set last_read_at = now()
  where chat_members.channel = chat_mark_read.channel and chat_members.user_id = (select auth.uid());
$$;

revoke execute on function
  public.chat_create_channel, public.chat_open_direct, public.chat_unread, public.chat_mark_read
  from public, anon;
grant execute on function
  public.chat_create_channel, public.chat_open_direct, public.chat_unread, public.chat_mark_read
  to authenticated;

-- Supabase Realtime pushes new and changed messages to the browsers; the rules above apply there too.
alter publication supabase_realtime add table public.chat_messages;
