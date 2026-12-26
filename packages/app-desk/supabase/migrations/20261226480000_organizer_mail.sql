-- The app "Organizer": a user's mail accounts in a tenant, each user's own. The messages stay on the mail servers.
create table public.organizer_accounts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  app_id text not null default 'organizer' check (app_id = 'organizer'),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  -- The account's name in the app ("Work").
  name text not null check (name <> ''),
  -- The user's name as the recipients see it.
  person text not null default '',
  email text not null check (email <> ''),
  signature text not null default '',
  -- New messages are written with it; one per user and tenant (the trigger below).
  is_default boolean not null default false,
  mail_enabled boolean not null default true,
  -- The server the messages come from.
  imap_host text not null default '',
  imap_port integer check (imap_port between 1 and 65535),
  imap_security text not null default 'tls' check (imap_security in ('tls', 'starttls', 'none')),
  imap_user text not null default '',
  -- The server that sends them.
  smtp_host text not null default '',
  smtp_port integer check (smtp_port between 1 and 65535),
  smtp_security text not null default 'tls' check (smtp_security in ('tls', 'starttls', 'none')),
  smtp_user text not null default '',
  created_at timestamptz not null default now(),
  -- Only for a tenant that has the app installed, and gone when it is uninstalled.
  foreign key (tenant_id, app_id) references public.tenant_apps on delete cascade
);

-- The passwords an account signs in to its servers with. Without rules and grants for the users: only the gateway
-- reads them, with the service's key; they are written by `organizer_set_account_passwords()`.
create table public.organizer_account_secrets (
  account_id uuid primary key references public.organizer_accounts on delete cascade,
  imap_password text not null default '',
  smtp_password text not null default ''
);

alter table public.organizer_accounts enable row level security;
alter table public.organizer_account_secrets enable row level security;

revoke all on public.organizer_account_secrets from anon, authenticated;
grant select on public.organizer_account_secrets to service_role;

grant select, insert, update, delete on public.organizer_accounts to authenticated;

create policy "Users read their own accounts" on public.organizer_accounts
  for select to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));
create policy "Users add their own accounts" on public.organizer_accounts
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));
create policy "Users change their own accounts" on public.organizer_accounts
  for update to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id))
  with check (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));
create policy "Users remove their own accounts" on public.organizer_accounts
  for delete to authenticated
  using (user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id));

-- A user has one default account in a tenant: making one the default takes it from the others.
create function private.organizer_keep_one_default() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.organizer_accounts
  set is_default = false
  where tenant_id = new.tenant_id and user_id = new.user_id and id <> new.id and is_default;

  return null;
end;
$$;

create trigger organizer_accounts_one_default
  after insert or update of is_default on public.organizer_accounts
  for each row when (new.is_default)
  execute function private.organizer_keep_one_default();

-- The passwords of an account of the user's own. A null one keeps the one there is.
create function public.organizer_set_account_passwords(
  account uuid,
  imap_password text,
  smtp_password text
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select from public.organizer_accounts
    where id = account and user_id = (select auth.uid()) and private.may_use_app(tenant_id, app_id)
  ) then
    raise exception 'There is no such account.';
  end if;

  insert into public.organizer_account_secrets (account_id, imap_password, smtp_password)
  values (
    account,
    coalesce(organizer_set_account_passwords.imap_password, ''),
    coalesce(organizer_set_account_passwords.smtp_password, '')
  )
  on conflict (account_id) do update set
    imap_password = coalesce(organizer_set_account_passwords.imap_password, organizer_account_secrets.imap_password),
    smtp_password = coalesce(organizer_set_account_passwords.smtp_password, organizer_account_secrets.smtp_password);
end;
$$;

revoke execute on function public.organizer_set_account_passwords from public, anon;
grant execute on function public.organizer_set_account_passwords to authenticated;
