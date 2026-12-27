-- The app "World clock": a city's name of the user's own; empty: the time zone's city.
alter table public.world_clock_cities
  add column label text not null default '' check (char_length(label) <= 40);

grant update (label) on public.world_clock_cities to authenticated;
