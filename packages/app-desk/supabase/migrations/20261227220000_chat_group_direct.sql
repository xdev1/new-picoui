-- Chat: a direct channel is of the user and any number of others, up to eight people in all: one per set of people,
-- found by `direct_key`, their ids in order with colons between them. With nobody else it is the user's own space.

-- A user's own space has their id once, like every other set of people.
update public.chat_channels set direct_key = split_part(direct_key, ':', 1)
where kind = 'direct' and split_part(direct_key, ':', 1) = split_part(direct_key, ':', 2);

drop function public.chat_open_direct(uuid, uuid);

-- The direct channel of the user and other members of the tenant (none: the user's own space), made when there is
-- none; its id.
create function public.chat_open_direct(tenant uuid, others uuid[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  -- Each of them once, as texts in their order: a pair's key is what it always was.
  people text[] := (
    select array_agg(distinct person::text order by person::text)
    from unnest(coalesce(others, '{}') || me) as person
  );
  key text := array_to_string(people, ':');
  channel uuid;
begin
  if not private.may_use_app(tenant, 'chat') then
    raise exception 'Chat is not for you in this workspace.';
  end if;

  if cardinality(people) > 8 then
    raise exception 'A direct message has at most 8 people.';
  end if;

  if exists (
    select from unnest(people) as person
    where not exists (
      select from public.memberships
      where tenant_id = tenant and user_id = person::uuid and removed_at is null
    )
  ) then
    raise exception 'Not a member of this workspace.';
  end if;

  insert into public.chat_channels (tenant_id, kind, direct_key) values (tenant, 'direct', key)
  on conflict (tenant_id, direct_key) do nothing
  returning id into channel;

  if channel is null then
    select id into channel from public.chat_channels where tenant_id = tenant and direct_key = key;
  else
    insert into public.chat_members (channel, tenant_id, user_id)
    select channel, tenant, person::uuid from unnest(people) as person;
  end if;

  return channel;
end;
$$;

revoke execute on function public.chat_open_direct from public, anon;
grant execute on function public.chat_open_direct to authenticated;

-- The user's channels, a direct one with all the others in it (none: the user's own space).
drop function public.chat_my_channels(uuid, uuid);

create function public.chat_my_channels(tenant uuid, also uuid default null)
returns table (
  id uuid, kind text, name text, topic text, created_by uuid, members bigint, read_until timestamptz, others uuid[],
  favorite boolean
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
    case when chat_channels.kind = 'direct' then coalesce((
      select array_agg(chat_members.user_id order by chat_members.user_id) from public.chat_members
      where chat_members.channel = chat_channels.id and chat_members.user_id <> (select auth.uid())
    ), '{}') end,
    coalesce(mine.favorite, false)
  from public.chat_channels
  left join public.chat_members as mine
    on mine.channel = chat_channels.id and mine.user_id = (select auth.uid())
  where chat_channels.tenant_id = tenant
    and private.may_use_app(tenant, 'chat')
    and (mine.user_id is not null or (chat_channels.id = also and chat_channels.kind = 'public'));
$$;

revoke execute on function public.chat_my_channels from public, anon;
grant execute on function public.chat_my_channels to authenticated;
