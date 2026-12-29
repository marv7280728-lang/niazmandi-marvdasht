create or replace function public.get_webpush_config()
returns jsonb
language sql
security definer
set search_path = ''
as $function$
  select decrypted_secret::jsonb
    from vault.decrypted_secrets
   where name = 'marvdasht_webpush_config'
   limit 1;
$function$;
revoke all on function public.get_webpush_config() from public, anon, authenticated;
grant execute on function public.get_webpush_config() to service_role;