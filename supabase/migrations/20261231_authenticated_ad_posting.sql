-- Require a registered, signed-in Supabase Auth user for every new ad.
-- Existing ads are preserved. The trigger protects all insert paths, including
-- SECURITY DEFINER RPCs, while explicit grants close anonymous RPC entry points.
begin;

create or replace function public.require_authenticated_ad_owner()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if auth.uid() is null then
    raise exception 'برای ثبت آگهی ابتدا حساب رایگان بسازید یا وارد حساب خود شوید.'
      using errcode = '42501';
  end if;
  return new;
end;
$function$;

revoke all on function public.require_authenticated_ad_owner() from public;

drop trigger if exists require_authenticated_ad_owner on public.ads;
create trigger require_authenticated_ad_owner
before insert on public.ads
for each row execute function public.require_authenticated_ad_owner();

revoke all on function public.submit_ad_guarded(
  text,text,text,text,text,text,text,text,jsonb,text,timestamp with time zone,uuid
) from public, anon;
grant execute on function public.submit_ad_guarded(
  text,text,text,text,text,text,text,text,jsonb,text,timestamp with time zone,uuid
) to authenticated;

revoke all on function public.lookup_ad_submission(uuid) from public, anon;
grant execute on function public.lookup_ad_submission(uuid) to authenticated;

commit;
