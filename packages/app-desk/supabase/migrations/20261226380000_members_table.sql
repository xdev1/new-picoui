-- The members' table: when and by whom a member was added, when they last signed in, the current members apart
-- from the former ones.

-- When a member was added, and by whom; unknown for the memberships that were there before.
alter table public.memberships add column added_at timestamptz;
alter table public.memberships alter column added_at set default now();
alter table public.memberships add column added_by uuid references auth.users on delete set null;

create or replace function public.add_member(tenant uuid, email text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  member uuid;
begin
  if not private.is_admin(tenant) then
    raise exception 'Only administrators add members.';
  end if;

  select id into member from auth.users where lower(users.email) = lower(add_member.email);

  if member is null then
    raise exception 'Nobody has an account with this email address.';
  end if;

  insert into public.memberships (tenant_id, user_id, added_by) values (tenant, member, (select auth.uid()))
  on conflict (tenant_id, user_id) do update
    set removed_at = null, added_at = now(), added_by = (select auth.uid())
    where memberships.removed_at is not null;
end;
$$;

-- A page of a tenant's members and former members whose name or email address has a text, and the number of all
-- that were found (`total`). `status`: `current` (the members), `admin`, `member` or `former`, `''` for all;
-- `in_group`: only a group's members; `outside_group`: only the members who are not in it. `sort`: `name`,
-- `email`, `role`, `added` or `seen`. When one was added, by whom, and their last sign-in only for the tenant's
-- administrators.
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
  take integer default 25
)
returns table (
  user_id uuid, name text, picture text, email text, role text, removed boolean, groups text[],
  added_at timestamptz, added_by text, last_seen timestamptz, total bigint
)
language sql stable security definer set search_path = '' as $$
  with asked as (
    select
      replace(replace(replace(btrim(query), '\', '\\'), '%', '\%'), '_', '\_') as escaped,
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

-- A tenant's numbers for its overview: its members, its administrators, its former members and its groups.
drop function public.tenant_counts;

create function public.tenant_counts(tenant uuid)
returns table (members bigint, administrators bigint, former bigint, groups bigint)
language sql stable security definer set search_path = '' as $$
  select
    (select count(*) from public.memberships where tenant_id = tenant and removed_at is null),
    (select count(*) from public.memberships where tenant_id = tenant and removed_at is null and role = 'admin'),
    (select count(*) from public.memberships where tenant_id = tenant and removed_at is not null),
    (select count(*) from public.groups where tenant_id = tenant)
  where private.is_member(tenant);
$$;

revoke execute on function public.find_members, public.tenant_counts from public, anon;
grant execute on function public.find_members, public.tenant_counts to authenticated;
