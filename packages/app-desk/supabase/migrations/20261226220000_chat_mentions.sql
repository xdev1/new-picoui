-- Chat: mentions. A message's text names a member as `<@` their id `>`; nothing else is stored.

-- The user's channels of a tenant with unread messages that mention them, each with their number.
create function public.chat_unread_mentions(tenant uuid) returns table (channel uuid, mentions bigint)
language sql stable set search_path = '' as $$
  select chat_members.channel, count(*)
  from public.chat_members
  join public.chat_messages on chat_messages.channel = chat_members.channel
  where chat_members.tenant_id = tenant
    and chat_members.user_id = (select auth.uid())
    and chat_messages.created_at > chat_members.last_read_at
    and chat_messages.deleted_at is null
    and chat_messages.author is distinct from (select auth.uid())
    and position('<@' || (select auth.uid()) || '>' in chat_messages.body) > 0
  group by chat_members.channel;
$$;

revoke execute on function public.chat_unread_mentions from public, anon;
grant execute on function public.chat_unread_mentions to authenticated;
