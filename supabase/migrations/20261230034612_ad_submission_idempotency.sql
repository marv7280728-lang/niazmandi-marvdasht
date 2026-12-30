create table if not exists private.ad_submission_idempotency (
  idempotency_key uuid primary key,
  owner_id uuid,
  ad_id uuid not null references public.ads(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table private.ad_submission_idempotency enable row level security;
revoke all on table private.ad_submission_idempotency from public, anon, authenticated, service_role;

create or replace function public.submit_ad_guarded(
  p_title text, p_category text, p_price text, p_area text, p_description text,
  p_seller text, p_phone text, p_icon text, p_details jsonb, p_website text,
  p_form_started_at timestamptz, p_idempotency_key uuid
)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare existing_owner uuid; existing_ad_id uuid; new_ad_id uuid;
begin
  if p_idempotency_key is null then
    raise exception using errcode = 'P0001', message = 'AD_SUBMISSION_KEY_REQUIRED';
  end if;
  if nullif(btrim(coalesce(p_website, '')), '') is not null then
    raise exception using errcode = 'P0001', message = 'AD_SUBMISSION_REJECTED';
  end if;
  if p_form_started_at is null
    or p_form_started_at > clock_timestamp() + interval '30 seconds'
    or clock_timestamp() - p_form_started_at < interval '2 seconds' then
    raise exception using errcode = 'P0001', message = 'AD_SUBMISSION_REJECTED';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_idempotency_key::text, 0));
  select owner_id, ad_id into existing_owner, existing_ad_id
    from private.ad_submission_idempotency where idempotency_key = p_idempotency_key;
  if found then
    if existing_owner is distinct from auth.uid() then
      raise exception using errcode = 'P0001', message = 'AD_SUBMISSION_KEY_INVALID';
    end if;
    return existing_ad_id;
  end if;
  new_ad_id := public.submit_ad(
    p_title, p_category, p_price, p_area, p_description, p_seller, p_phone, p_icon, p_details
  );
  insert into private.ad_submission_idempotency(idempotency_key, owner_id, ad_id)
  values (p_idempotency_key, auth.uid(), new_ad_id);
  return new_ad_id;
end;
$function$;

revoke all on function public.submit_ad_guarded(text,text,text,text,text,text,text,text,jsonb,text,timestamptz,uuid) from public;
grant execute on function public.submit_ad_guarded(text,text,text,text,text,text,text,text,jsonb,text,timestamptz,uuid) to anon, authenticated, service_role;

create or replace function public.lookup_ad_submission(p_idempotency_key uuid)
returns uuid
language sql
security definer
set search_path to ''
as $function$
  select ad_id from private.ad_submission_idempotency
   where idempotency_key = p_idempotency_key
     and owner_id is not distinct from auth.uid()
   limit 1;
$function$;

revoke all on function public.lookup_ad_submission(uuid) from public;
grant execute on function public.lookup_ad_submission(uuid) to anon, authenticated, service_role;
