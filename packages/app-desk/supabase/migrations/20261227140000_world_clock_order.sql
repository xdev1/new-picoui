-- The app "World clock": the user's own order of their cities.
alter table public.world_clock_cities add column position integer not null default 0;

-- The cities there already keep the order they were added in.
update public.world_clock_cities
set position = numbered.position
from (
  select id, (row_number() over (partition by tenant_id, user_id order by created_at))::integer - 1 as position
  from public.world_clock_cities
) as numbered
where world_clock_cities.id = numbered.id;

grant update (position) on public.world_clock_cities to authenticated;

create policy "Users order their own cities" on public.world_clock_cities
  for update to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id))
  with check (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));

-- The user's cities of a tenant in a new order: the given time zones, in one statement. One of them that is not
-- named keeps its position.
create function public.world_clock_reorder(tenant uuid, time_zones text[]) returns void
language sql set search_path = '' as $$
  update public.world_clock_cities
  set position = (ordered.place - 1)::integer
  from unnest(time_zones) with ordinality as ordered (time_zone, place)
  where world_clock_cities.tenant_id = tenant
    and world_clock_cities.user_id = (select auth.uid())
    and world_clock_cities.time_zone = ordered.time_zone;
$$;

revoke execute on function public.world_clock_reorder from public, anon;
