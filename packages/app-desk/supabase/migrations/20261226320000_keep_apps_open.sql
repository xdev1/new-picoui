-- Whether the apps a user opened stay alive beside the shown one, listed in the taskbar: a tenant's default, and
-- a user's own choice ('workspace': the tenant's).
alter table public.tenants
  add column keep_apps_open boolean not null default true;

alter table public.user_settings
  add column keep_apps_open text not null default 'workspace'
    check (keep_apps_open in ('workspace', 'on', 'off'));
