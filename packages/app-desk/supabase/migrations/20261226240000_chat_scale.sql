-- Chat for a tenant of thousands of members: nothing asks for all of them. The people come by a search and by
-- their ids, a channel with the number of its members, the messages live by a topic per channel, and who is there
-- by a heartbeat.

-- Who has Chat open: a row per user, renewed every minute while it is; somebody is there for two minutes after it.
-- Only the functions below read and write it.
create table public.chat_presence (
  tenant_id uuid not null,
  app_id text not null default 'chat' check (app_id = 'chat'),
  user_id uuid not null,
  seen_at timestamptz not null default now(),
  primary key (tenant_id, user_id),
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade,
  foreign key (tenant_id, user_id) references public.memberships (tenant_id, user_id) on delete cascade
);

alter table public.chat_presence enable row level security;

-- The user has Chat open in a tenant (`here`), or closed it.
create function public.chat_beat(tenant uuid, here boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.may_use_app(tenant, 'chat') then
    return;
  end if;

  if here then
    insert into public.chat_presence (tenant_id, user_id) values (tenant, (select auth.uid()))
    on conflict (tenant_id, user_id) do update set seen_at = now();
  else
    delete from public.chat_presence where tenant_id = tenant and user_id = (select auth.uid());
  end if;
end;
$$;

-- Members of a tenant and former ones by their ids, as Chat shows them: the name (else the email address), the
-- picture, and whether they have Chat open.
create function public.chat_people(tenant uuid, ids uuid[])
returns table (user_id uuid, name text, picture text, email text, active boolean)
language sql stable security definer set search_path = '' as $$
  select
    memberships.user_id,
    coalesce(nullif(profiles.name, ''), users.email::text),
    profiles.picture,
    users.email::text,
    coalesce(chat_presence.seen_at > now() - interval '2 minutes', false)
  from public.memberships
  join auth.users on users.id = memberships.user_id
  join public.profiles on profiles.user_id = memberships.user_id
  left join public.chat_presence
    on chat_presence.tenant_id = memberships.tenant_id and chat_presence.user_id = memberships.user_id
  where memberships.tenant_id = tenant
    and memberships.user_id = any (ids)
    and private.may_use_app(tenant, 'chat');
$$;

-- A page of a tenant's members whose name or email address has a text, with the number of all of them (`total`).
-- With a channel the user reads: only its members (`in_channel`), only the others (`false`), or all, its members
-- first. `sort`: `name`, `email`, `active` (who has Chat open first), or `match` (who starts with the text first).
create function public.chat_find_members(
  tenant uuid,
  query text default '',
  channel uuid default null,
  in_channel boolean default null,
  with_me boolean default false,
  sort text default 'name',
  descending boolean default false,
  skip integer default 0,
  take integer default 20
)
returns table (user_id uuid, name text, picture text, email text, active boolean, total bigint)
language sql stable security definer set search_path = '' as $$
  with asked as (
    select
      replace(replace(replace(btrim(query), '\', '\\'), '%', '\%'), '_', '\_') as escaped,
      chat_find_members.channel as channel
  ),
  found as (
    select
      memberships.user_id,
      coalesce(nullif(profiles.name, ''), users.email::text) as name,
      profiles.picture,
      users.email::text as email,
      coalesce(chat_presence.seen_at > now() - interval '2 minutes', false) as active,
      chat_members.user_id is not null as inside,
      asked.escaped
    from asked
    join public.memberships on memberships.tenant_id = tenant and memberships.removed_at is null
    join auth.users on users.id = memberships.user_id
    join public.profiles on profiles.user_id = memberships.user_id
    left join public.chat_presence
      on chat_presence.tenant_id = memberships.tenant_id and chat_presence.user_id = memberships.user_id
    left join public.chat_members
      on chat_members.channel = asked.channel and chat_members.user_id = memberships.user_id
    where private.may_use_app(tenant, 'chat')
      and (asked.channel is null or private.chat_may_read(asked.channel))
      and (with_me or memberships.user_id <> (select auth.uid()))
  )
  select found.user_id, found.name, found.picture, found.email, found.active, count(*) over ()
  from found
  where (in_channel is null or found.inside = in_channel)
    and (found.name ilike '%' || found.escaped || '%' or found.email ilike '%' || found.escaped || '%')
  order by
    case when in_channel is null then not found.inside end,
    case when sort = 'match' then found.name not ilike found.escaped || '%' end,
    case when sort = 'active' then found.active = descending end,
    case when sort = 'email' and not descending then found.email end,
    case when sort = 'email' and descending then found.email end desc,
    case when sort <> 'email' and descending then lower(found.name) end desc,
    lower(found.name),
    found.user_id
  offset greatest(skip, 0)
  limit least(greatest(take, 1), 200);
$$;

-- The channels the user is in, each with the number of its members, up to when the user read it, and for a direct
-- one the other one in it (none: the user's own space). `also`: a public channel the user looks at without being in
-- it (`read_until` is null then).
create function public.chat_my_channels(tenant uuid, also uuid default null)
returns table (
  id uuid, kind text, name text, topic text, created_by uuid, members bigint, read_until timestamptz, other uuid
)
language sql stable security definer set search_path = '' as $$
  select
    chat_channels.id,
    chat_channels.kind,
    chat_channels.name,
    chat_channels.topic,
    chat_channels.created_by,
    (select count(*) from public.chat_members where chat_members.channel = chat_channels.id),
    mine.last_read_at,
    case when chat_channels.kind = 'direct' then (
      select chat_members.user_id from public.chat_members
      where chat_members.channel = chat_channels.id and chat_members.user_id <> (select auth.uid())
      limit 1
    ) end
  from public.chat_channels
  left join public.chat_members as mine
    on mine.channel = chat_channels.id and mine.user_id = (select auth.uid())
  where chat_channels.tenant_id = tenant
    and private.may_use_app(tenant, 'chat')
    and (mine.user_id is not null or (chat_channels.id = also and chat_channels.kind = 'public'));
$$;

-- A page of the channels with a name that the user reads (the public ones, and the private ones they are in) and
-- whose name or topic has a text, with the number of all of them (`total`). `sort`: `name`, `kind`, `members`, or
-- `joined` (the user's own first).
create function public.chat_find_channels(
  tenant uuid,
  query text default '',
  sort text default 'name',
  descending boolean default false,
  skip integer default 0,
  take integer default 25
)
returns table (
  id uuid, kind text, name text, topic text, created_by uuid, members bigint, read_until timestamptz, total bigint
)
language sql stable security definer set search_path = '' as $$
  with asked as (
    select '%' || replace(replace(replace(btrim(query), '\', '\\'), '%', '\%'), '_', '\_') || '%' as pattern
  ),
  found as (
    select
      chat_channels.id,
      chat_channels.kind,
      chat_channels.name,
      chat_channels.topic,
      chat_channels.created_by,
      (select count(*) from public.chat_members where chat_members.channel = chat_channels.id) as members,
      mine.last_read_at as read_until
    from asked
    join public.chat_channels on chat_channels.tenant_id = tenant and chat_channels.kind <> 'direct'
    left join public.chat_members as mine
      on mine.channel = chat_channels.id and mine.user_id = (select auth.uid())
    where private.may_use_app(tenant, 'chat')
      and (chat_channels.kind = 'public' or mine.user_id is not null)
      and (chat_channels.name ilike asked.pattern or chat_channels.topic ilike asked.pattern)
  )
  select found.*, count(*) over ()
  from found
  order by
    case when sort = 'joined' then (found.read_until is null) <> descending end,
    case when sort = 'members' and not descending then found.members end,
    case when sort = 'members' and descending then found.members end desc,
    case when sort = 'kind' and not descending then found.kind end,
    case when sort = 'kind' and descending then found.kind end desc,
    case when sort = 'name' and descending then lower(found.name) end desc,
    lower(found.name),
    found.id
  offset greatest(skip, 0)
  limit least(greatest(take, 1), 500);
$$;

revoke execute on function
  public.chat_beat, public.chat_people, public.chat_find_members, public.chat_my_channels,
  public.chat_find_channels
  from public, anon;
grant execute on function
  public.chat_beat, public.chat_people, public.chat_find_members, public.chat_my_channels,
  public.chat_find_channels
  to authenticated;

-- Live: the database tells what happened, each to a topic of Supabase Realtime that only who it concerns hears.
-- A message to its channel's topic, `chat:` and the channel's id.
create function private.chat_tell_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send(
    jsonb_build_object(
      'id', new.id,
      'channel', new.channel,
      'parent', new.parent,
      'author', new.author,
      'body', new.body,
      'created_at', new.created_at,
      'edited_at', new.edited_at,
      'deleted_at', new.deleted_at
    ),
    case when tg_op = 'INSERT' then 'message-new' else 'message-changed' end,
    'chat:' || new.channel,
    true
  );

  return null;
end;
$$;

create trigger chat_tell_message after insert or update on public.chat_messages
  for each row execute function private.chat_tell_message();

-- A channel's new name or topic to its topic.
create function private.chat_tell_channel() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send(jsonb_build_object('channel', new.id), 'channel-changed', 'chat:' || new.id, true);

  return null;
end;
$$;

create trigger chat_tell_channel after update on public.chat_channels
  for each row execute function private.chat_tell_channel();

-- Somebody was put into a channel or is no longer in one (also: the channel is gone): to their own topic,
-- `chat-user:` and their id.
create function private.chat_tell_member() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  member record := coalesce(new, old);
begin
  perform realtime.send(
    jsonb_build_object('channel', member.channel, 'tenant', member.tenant_id),
    'membership',
    'chat-user:' || member.user_id,
    true
  );

  return null;
end;
$$;

create trigger chat_tell_member after insert or delete on public.chat_members
  for each row execute function private.chat_tell_member();

-- Who hears a topic: a channel's whoever reads the channel, a user's only that user. Nobody sends to them but the
-- database.
create policy "Chat: who reads a channel hears it, users hear their own topic" on realtime.messages
  for select to authenticated
  using (
    case
      when realtime.topic() ~ '^chat:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
        then private.chat_may_read(substring(realtime.topic() from 6)::uuid)
      when realtime.topic() ~ '^chat-user:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
        then substring(realtime.topic() from 11)::uuid = (select auth.uid())
      else false
    end
  );

-- No browser listens to the table's changes any more.
alter publication supabase_realtime drop table public.chat_messages;
