-- Chat: the threads the user takes part in.

-- A page of the threads in which the user wrote the first message or a reply, the one answered last first: the
-- first message, its channel, how many replies it has and when the last one was written. Under the rules: only
-- of channels the user reads.
create function public.chat_my_threads(tenant uuid, skip integer default 0, take integer default 30)
returns table (
  id uuid, channel uuid, parent uuid, author uuid, body text, created_at timestamptz, edited_at timestamptz,
  deleted_at timestamptz, channel_kind text, channel_name text, replies bigint, last_at timestamptz
)
language sql stable set search_path = '' as $$
  select
    first.id, first.channel, first.parent, first.author, first.body, first.created_at, first.edited_at,
    first.deleted_at, chat_channels.kind, chat_channels.name, count(*), max(reply.created_at)
  from public.chat_messages as first
  join public.chat_channels on chat_channels.id = first.channel
  join public.chat_messages as reply on reply.parent = first.id and reply.deleted_at is null
  where first.tenant_id = tenant and first.parent is null
  group by first.id, chat_channels.id
  having first.author = (select auth.uid()) or bool_or(reply.author = (select auth.uid()))
  order by max(reply.created_at) desc
  offset skip limit take;
$$;

revoke execute on function public.chat_my_threads from public, anon;
grant execute on function public.chat_my_threads to authenticated;
