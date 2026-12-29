create or replace function public.get_webpush_config()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_config jsonb;
begin
  if coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role' then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  select decrypted_secret::jsonb
    into v_config
    from vault.decrypted_secrets
   where name = 'marvdasht_webpush_config'
   limit 1;
  return v_config;
end;
$function$;
revoke all on function public.get_webpush_config() from public, anon, authenticated;
grant execute on function public.get_webpush_config() to service_role;