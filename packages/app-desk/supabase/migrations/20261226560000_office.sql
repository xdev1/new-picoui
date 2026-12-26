-- The app "Office": a tenant's Euro-Office document server, which edits the documents of Files.

create table public.office_settings (
  tenant_id uuid primary key,
  app_id text not null default 'office' check (app_id = 'office'),
  -- The document server's address, as the members' browsers reach it.
  server text not null check (server <> ''),
  -- Whether its secret is set: the secret itself is in `office_secrets`.
  has_secret boolean not null default false,
  -- Whether the editor has its own chat between a document's editors.
  chat boolean not null default false,
  -- Only for a tenant that has the app installed, and gone when it is uninstalled.
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade
);

-- The secret the gateway signs with for the document server (its JWT secret). Without rules and grants for the
-- users: only the gateway reads it, with the service's key; it is written by `office_save_settings()`.
create table public.office_secrets (
  tenant_id uuid primary key references public.office_settings on delete cascade,
  secret text not null default ''
);

alter table public.office_settings enable row level security;
alter table public.office_secrets enable row level security;

revoke all on public.office_secrets from anon, authenticated;
grant select on public.office_secrets to service_role;

grant select on public.office_settings to authenticated;

create policy "The app's users see its document server" on public.office_settings
  for select to authenticated using (private.may_use_app(tenant_id, app_id));

-- Sets a tenant's document server, by one of its administrators. A null `secret` keeps the one there is.
create function public.office_save_settings(tenant uuid, server text, secret text, chat boolean default false)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin(tenant) then
    raise exception 'Only administrators set the document server.';
  end if;

  insert into public.office_settings (tenant_id, server, chat)
  values (tenant, office_save_settings.server, office_save_settings.chat)
  on conflict (tenant_id) do update set server = office_save_settings.server, chat = office_save_settings.chat;

  insert into public.office_secrets (tenant_id, secret)
  values (tenant, coalesce(office_save_settings.secret, ''))
  on conflict (tenant_id) do update set
    secret = coalesce(office_save_settings.secret, office_secrets.secret);

  update public.office_settings
  set has_secret = (select office_secrets.secret <> '' from public.office_secrets where office_secrets.tenant_id = tenant)
  where tenant_id = tenant;
end;
$$;

revoke execute on function public.office_save_settings from public, anon;
grant execute on function public.office_save_settings to authenticated;
