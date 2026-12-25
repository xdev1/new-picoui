-- A direct channel may be the user's own: with themselves as the other one it has one member, a place for notes
-- and drafts that nobody else reads.
create or replace function public.chat_open_direct(tenant uuid, other uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  key text := least(me::text, other::text) || ':' || greatest(me::text, other::text);
  channel uuid;
begin
  if not private.may_use_app(tenant, 'chat') then
    raise exception 'Chat is not for you in this workspace.';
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
    insert into public.chat_members (channel, tenant_id, user_id)
    select channel, tenant, member from (select me as member union select other) as members;
  end if;

  return channel;
end;
$$;
