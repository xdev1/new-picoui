-- A tenant's own texts of the shell's top bar; '': the shell's ("App Desk", the tenant's name).
alter table public.tenants
  add column headline text not null default '' check (char_length(headline) <= 60),
  add column subheadline text not null default '' check (char_length(subheadline) <= 60);
