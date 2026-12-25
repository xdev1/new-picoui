-- Chat: threads. A reply belongs to a first message of its channel and is shown with it, not among the channel's
-- messages. One level: a reply to a reply belongs to the same first message.

alter table public.chat_messages
  add column parent uuid references public.chat_messages on delete cascade;

create index chat_messages_parent on public.chat_messages (parent, created_at) where parent is not null;

-- A reply is in its first message's channel, and never the start of a thread itself.
create function private.chat_reply_placed() returns trigger
language plpgsql set search_path = '' as $$
declare
  first public.chat_messages;
begin
  select * into first from public.chat_messages where id = new.parent;

  if first.id is null or first.channel <> new.channel then
    raise exception 'The message to reply to is not in this channel.';
  end if;

  new.parent := coalesce(first.parent, first.id);

  return new;
end;
$$;

create trigger chat_reply_placed before insert on public.chat_messages
  for each row when (new.parent is not null) execute function private.chat_reply_placed();

-- Of the given first messages those with replies: how many, and when the last one was written.
create function public.chat_thread_summaries(parents uuid[])
returns table (parent uuid, replies bigint, last_at timestamptz)
language sql stable set search_path = '' as $$
  select chat_messages.parent, count(*), max(chat_messages.created_at)
  from public.chat_messages
  where chat_messages.parent = any (parents) and chat_messages.deleted_at is null
  group by chat_messages.parent;
$$;

revoke execute on function public.chat_thread_summaries from public, anon;
grant execute on function public.chat_thread_summaries to authenticated;
