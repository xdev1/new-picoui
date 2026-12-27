-- The app "Chat": the search of the messages.

-- Texts are found anywhere in a message (`ilike '%…%'`): an index of the texts' trigrams makes that fast.
create extension if not exists pg_trgm with schema extensions;

create index chat_messages_body on public.chat_messages using gin (body extensions.gin_trgm_ops);

-- The messages and replies of a tenant that fit a search, the newest first; not the deleted ones. With the user's
-- rights, so only what they may read. `terms` and `authors` are patterns (`%text%`): a message has all the terms,
-- its author's name one of the authors'; `channels`: the ids it may be in, none given: any; `after` (included) and
-- `before`: when it was written. A search that asks for nothing finds nothing.
create function public.chat_search(
  tenant uuid, terms text[], authors text[], channels uuid[], after timestamptz, before timestamptz,
  skip integer default 0, take integer default 30
)
returns table (
  id uuid, channel uuid, parent uuid, author uuid, body text, created_at timestamptz, edited_at timestamptz,
  deleted_at timestamptz, channel_kind text, channel_name text
)
language sql stable set search_path = '' as $$
  select
    message.id, message.channel, message.parent, message.author, message.body, message.created_at,
    message.edited_at, message.deleted_at, chat_channels.kind, chat_channels.name
  from public.chat_messages as message
  join public.chat_channels on chat_channels.id = message.channel
  where message.tenant_id = tenant
    and message.deleted_at is null
    and (
      cardinality(terms) > 0 or cardinality(authors) > 0 or channels is not null
      or after is not null or before is not null
    )
    and not exists (select from unnest(terms) as term where message.body not ilike term)
    and (
      cardinality(authors) = 0
      or exists (
        select from public.profiles
        where profiles.user_id = message.author and profiles.name ilike any (authors)
      )
    )
    and (channels is null or message.channel = any (channels))
    and (after is null or message.created_at >= after)
    and (before is null or message.created_at < before)
  order by message.created_at desc
  offset skip limit take;
$$;

revoke execute on function public.chat_search from public, anon;
grant execute on function public.chat_search to authenticated;
