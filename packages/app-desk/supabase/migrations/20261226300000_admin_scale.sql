-- The administration for a tenant of many members and groups: its lists are paged, searched and sorted here, and
-- nothing is loaded as a whole.

-- A page of a tenant's members (and former ones) whose name or email address has a text, each with the names of
-- their groups, and the number of all of them (`total`). `status`: `admin`, `member` or `former`; `''`: all.
-- `in_group`: only a group's members; `outside_group`: only who is not in it, and no former ones. `sort`: `name`,
-- `email` or `role`.
create function public.find_members(
  tenant uuid,
  query text default '',
  status text default '',
  in_group uuid default null,
  outside_group uuid default null,
  sort text default 'name',
  descending boolean default false,
  skip integer default 0,
  take integer default 25
)
returns table (
  user_id uuid, name text, picture text, email text, role text, removed boolean, groups text[], total bigint
)
language sql stable security definer set search_path = '' as $$
  with asked as (
    select replace(replace(replace(btrim(query), '\', '\\'), '%', '\%'), '_', '\_') as escaped
  ),
  found as (
    select
      memberships.user_id,
      profiles.name,
      profiles.picture,
      users.email::text as email,
      memberships.role,
      memberships.removed_at is not null as removed,
      lower(coalesce(nullif(profiles.name, ''), users.email::text)) as shown,
      case when memberships.removed_at is not null then 'former' else memberships.role end as status
    from public.memberships
    join auth.users on users.id = memberships.user_id
    join public.profiles on profiles.user_id = memberships.user_id
    cross join asked
    where memberships.tenant_id = tenant
      and private.is_member(tenant)
      and (profiles.name ilike '%' || asked.escaped || '%' or users.email::text ilike '%' || asked.escaped || '%')
      and (in_group is null or exists (
        select from public.group_members
        where group_members.group_id = in_group and group_members.user_id = memberships.user_id
      ))
      and (outside_group is null or (memberships.removed_at is null and not exists (
        select from public.group_members
        where group_members.group_id = outside_group and group_members.user_id = memberships.user_id
      )))
  )
  select
    found.user_id, found.name, found.picture, found.email, found.role, found.removed,
    array(
      select groups.name from public.group_members
      join public.groups on groups.id = group_members.group_id
      where group_members.tenant_id = tenant and group_members.user_id = found.user_id
      order by groups.name
    ),
    count(*) over ()
  from found
  where find_members.status = '' or found.status = find_members.status
  order by
    case when sort = 'role' and not descending then array_position(array['admin', 'member', 'former'], found.status) end,
    case when sort = 'role' and descending then array_position(array['admin', 'member', 'former'], found.status) end desc,
    case when sort = 'email' and not descending then found.email end,
    case when sort = 'email' and descending then found.email end desc,
    case when sort = 'name' and descending then found.shown end desc,
    found.shown,
    found.user_id
  offset greatest(skip, 0)
  limit least(greatest(take, 1), 500);
$$;

-- A page of a tenant's groups whose name has a text, each with the number of its members and the names of its
-- first five, and the number of all groups found (`total`). `sort`: `name` or `size`.
create function public.find_groups(
  tenant uuid,
  query text default '',
  sort text default 'name',
  descending boolean default false,
  skip integer default 0,
  take integer default 25
)
returns table (id uuid, name text, size bigint, first_members text[], total bigint)
language sql stable security definer set search_path = '' as $$
  with found as (
    select
      groups.id,
      groups.name,
      (select count(*) from public.group_members where group_members.group_id = groups.id) as size
    from public.groups
    where groups.tenant_id = tenant
      and private.is_member(tenant)
      and groups.name ilike
        '%' || replace(replace(replace(btrim(query), '\', '\\'), '%', '\%'), '_', '\_') || '%'
  )
  select
    found.id, found.name, found.size,
    array(
      select coalesce(nullif(profiles.name, ''), users.email::text)
      from public.group_members
      join public.profiles on profiles.user_id = group_members.user_id
      join auth.users on users.id = group_members.user_id
      where group_members.group_id = found.id
      order by 1
      limit 5
    ),
    count(*) over ()
  from found
  order by
    case when sort = 'size' and not descending then found.size end,
    case when sort = 'size' and descending then found.size end desc,
    case when sort = 'name' and descending then lower(found.name) end desc,
    lower(found.name),
    found.id
  offset greatest(skip, 0)
  limit least(greatest(take, 1), 500);
$$;

-- A tenant's numbers for its overview: its members, its administrators and its groups.
create function public.tenant_counts(tenant uuid)
returns table (members bigint, administrators bigint, groups bigint)
language sql stable security definer set search_path = '' as $$
  select
    (select count(*) from public.memberships where tenant_id = tenant and removed_at is null),
    (select count(*) from public.memberships where tenant_id = tenant and removed_at is null and role = 'admin'),
    (select count(*) from public.groups where tenant_id = tenant)
  where private.is_member(tenant);
$$;

revoke execute on function public.find_members, public.find_groups, public.tenant_counts from public, anon;
grant execute on function public.find_members, public.find_groups, public.tenant_counts to authenticated;
