-- A tenant is created with its settings: the top bar's texts and whether opened apps stay open.
drop function public.create_tenant(text, text);

create function public.create_tenant(
  slug text,
  name text,
  headline text default '',
  subheadline text default '',
  keep_apps_open boolean default true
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

  insert into public.tenants (slug, name, headline, subheadline, keep_apps_open)
  values (
    create_tenant.slug,
    create_tenant.name,
    create_tenant.headline,
    create_tenant.subheadline,
    create_tenant.keep_apps_open
  )
  returning id into tenant;

  insert into public.memberships (tenant_id, user_id, role) values (tenant, (select auth.uid()), 'admin');

  return tenant;
end;
$$;

revoke execute on function public.create_tenant from public, anon;
grant execute on function public.create_tenant to authenticated;
