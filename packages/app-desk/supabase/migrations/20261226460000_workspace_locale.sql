-- A tenant's language, formats and time zone: what a member has who chose none of their own.
alter table public.tenants
  add column language text not null default 'en' check (language in ('en', 'de')),
  -- `language`: the formats of the language; else a locale.
  add column region text not null default 'language'
    check (region in ('language', 'en-US', 'en-GB', 'de-DE', 'de-AT', 'de-CH')),
  -- An IANA time zone; `''`: each member's device's.
  add column time_zone text not null default '';

-- A user's own: `workspace` (as the tenant says) is what a new user has. Their time zone: `''` as the tenant says,
-- `browser` the device's.
alter table public.user_settings
  alter column language set default 'workspace',
  alter column region set default 'workspace';

drop function public.create_tenant(text, text, text, text, boolean);

create function public.create_tenant(
  slug text,
  name text,
  headline text default '',
  subheadline text default '',
  keep_apps_open boolean default true,
  language text default 'en',
  region text default 'language',
  time_zone text default ''
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  tenant uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in.';
  end if;

  if not (private.is_operator() or (select self_service from public.instance_settings)) then
    raise exception 'Only operators create workspaces here.';
  end if;

  insert into public.tenants (slug, name, headline, subheadline, keep_apps_open, language, region, time_zone)
  values (
    create_tenant.slug,
    create_tenant.name,
    create_tenant.headline,
    create_tenant.subheadline,
    create_tenant.keep_apps_open,
    create_tenant.language,
    create_tenant.region,
    create_tenant.time_zone
  )
  returning id into tenant;

  insert into public.memberships (tenant_id, user_id, role) values (tenant, (select auth.uid()), 'admin');

  return tenant;
end;
$$;

revoke execute on function public.create_tenant from public, anon;
grant execute on function public.create_tenant to authenticated;
