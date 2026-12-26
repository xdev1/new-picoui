-- The members' filter by name: `named`, a text the member's name has (beside `query`, which also reads the email
-- address).
drop function public.find_members;

create function public.find_members(
  tenant uuid,
  query text default '',
  status text default '',
  in_group uuid default null,
  outside_group uuid default null,
  sort text default 'name',
  descending boolean default false,
  skip integer default 0,
  take integer default 25,
  named text default ''
)
returns table (
  user_id uuid, name text, picture text, email text, role text, removed boolean, groups text[],
  added_at timestamptz, added_by text, last_seen timestamptz, total bigint
)
language sql stable security definer set search_path = '' as $$
  with asked as (
    select
      replace(replace(replace(btrim(query), '\', '\\'), '%', '\%'), '_', '\_') as escaped,
      replace(replace(replace(btrim(named), '\', '\\'), '%', '\%'), '_', '\_') as escaped_name,
      private.is_admin(tenant) as admin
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
      case when memberships.removed_at is not null then 'former' else memberships.role end as status,
      case when asked.admin then memberships.added_at end as added_at,
      case when asked.admin then memberships.added_by end as added_by,
      case when asked.admin then users.last_sign_in_at end as last_seen
    from public.memberships
    join auth.users on users.id = memberships.user_id
    join public.profiles on profiles.user_id = memberships.user_id
    cross join asked
    where memberships.tenant_id = tenant
      and private.is_member(tenant)
      and (profiles.name ilike '%' || asked.escaped || '%' or users.email::text ilike '%' || asked.escaped || '%')
      and profiles.name ilike '%' || asked.escaped_name || '%'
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
    found.added_at,
    (
      select coalesce(nullif(profiles.name, ''), users.email::text)
      from auth.users join public.profiles on profiles.user_id = users.id
      where users.id = found.added_by
    ),
    found.last_seen,
    count(*) over ()
  from found
  where find_members.status = ''
    or found.status = find_members.status
    or (find_members.status = 'current' and found.status <> 'former')
  order by
    case when sort = 'role' and not descending then array_position(array['admin', 'member', 'former'], found.status) end,
    case when sort = 'role' and descending then array_position(array['admin', 'member', 'former'], found.status) end desc,
    case when sort = 'email' and not descending then found.email end,
    case when sort = 'email' and descending then found.email end desc,
    case when sort = 'added' and not descending then found.added_at end nulls last,
    case when sort = 'added' and descending then found.added_at end desc nulls last,
    case when sort = 'seen' and not descending then found.last_seen end nulls last,
    case when sort = 'seen' and descending then found.last_seen end desc nulls last,
    case when sort = 'name' and descending then found.shown end desc,
    found.shown,
    found.user_id
  offset greatest(skip, 0)
  limit least(greatest(take, 1), 500);
$$;

revoke execute on function public.find_members from public, anon;
grant execute on function public.find_members to authenticated;
