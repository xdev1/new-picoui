-- The accent of a user who chose none is indigo. The theme's own accent (`default`) is no choice any more.
alter table public.user_settings alter column accent set default 'indigo';

update public.user_settings set accent = 'indigo' where accent = 'default';
