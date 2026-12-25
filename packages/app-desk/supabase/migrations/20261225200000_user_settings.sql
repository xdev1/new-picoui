-- A user's own settings of the shell, the same in every tenant. No row: the defaults.
create table public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  language text not null default 'en',
  color_scheme text not null default 'system',
  theme text not null default 'default',
  accent text not null default 'default'
);

alter table public.user_settings enable row level security;

grant select, insert, update on public.user_settings to authenticated;

create policy "Users read their settings" on public.user_settings
  for select to authenticated using (user_id = auth.uid());
create policy "Users make their settings" on public.user_settings
  for insert to authenticated with check (user_id = auth.uid());
create policy "Users change their settings" on public.user_settings
  for update to authenticated using (user_id = auth.uid());
