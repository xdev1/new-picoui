-- The app "World clock": several cities of a user may have one time zone (Berlin, Hamburg, Munich), each with its
-- name; so a city is known by its id.
alter table public.world_clock_cities
  drop constraint world_clock_cities_tenant_id_user_id_time_zone_key;

drop function public.world_clock_reorder(uuid, text[]);

-- The user's cities of a tenant in a new order: the given ids, in one statement. One that is not named keeps its
-- position.
create function public.world_clock_reorder(tenant uuid, cities uuid[]) returns void
language sql set search_path = '' as $$
  update public.world_clock_cities
  set position = (ordered.place - 1)::integer
  from unnest(cities) with ordinality as ordered (id, place)
  where world_clock_cities.tenant_id = tenant
    and world_clock_cities.user_id = (select auth.uid())
    and world_clock_cities.id = ordered.id;
$$;

revoke execute on function public.world_clock_reorder from public, anon;
