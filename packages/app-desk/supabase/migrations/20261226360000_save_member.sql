-- A member's role and groups, saved together: the members' edit form.
create function public.save_member(tenant uuid, member uuid, role text, groups uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin(tenant) then
    raise exception 'Only administrators change a member.';
  end if;

  if role not in ('admin', 'member') then
    raise exception 'A role is "admin" or "member".';
  end if;

  -- A tenant keeps an administrator: nobody changes their own role.
  if member = (select auth.uid()) and role <> 'admin' then
    raise exception 'You cannot change your own role.';
  end if;

  update public.memberships set role = save_member.role
  where tenant_id = tenant and user_id = member and removed_at is null;

  if not found then
    raise exception 'They are no member of this workspace.';
  end if;

  delete from public.group_members
  where tenant_id = tenant and user_id = member and group_id <> all (groups);

  insert into public.group_members (tenant_id, group_id, user_id)
  select distinct tenant, group_id, member from unnest(groups) as group_id
  on conflict do nothing;
end;
$$;

revoke execute on function public.save_member from public, anon;
grant execute on function public.save_member to authenticated;
