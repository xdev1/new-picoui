-- Chat: a user's favorite conversations, the first section of their list.

alter table public.chat_members add column favorite boolean not null default false;

-- Makes a channel the user is in a favorite of theirs, or no longer one.
create function public.chat_set_favorite(channel uuid, favorite boolean) returns void
language sql security definer set search_path = '' as $$
  update public.chat_members set favorite = chat_set_favorite.favorite
  where chat_members.channel = chat_set_favorite.channel and chat_members.user_id = (select auth.uid());
$$;

revoke execute on function public.chat_set_favorite from public, anon;
grant execute on function public.chat_set_favorite to authenticated;

-- The user's channels, now with whether each is a favorite.
drop function public.chat_my_channels(uuid, uuid);

create function public.chat_my_channels(tenant uuid, also uuid default null)
returns table (
  id uuid, kind text, name text, topic text, created_by uuid, members bigint, read_until timestamptz, other uuid,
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
    case when chat_channels.kind = 'direct' then (
      select chat_members.user_id from public.chat_members
      where chat_members.channel = chat_channels.id and chat_members.user_id <> (select auth.uid())
      limit 1
    ) end,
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
