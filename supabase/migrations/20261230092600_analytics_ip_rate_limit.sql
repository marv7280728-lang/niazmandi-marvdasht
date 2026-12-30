-- Rate-limit anonymous analytics RPCs by the gateway-provided client IP.
-- The app currently calls track_analytics_event_v2; v1 is covered as a legacy endpoint.
-- IPs are not stored in clear text: only a keyed 64-bit fingerprint is kept in
-- an UNLOGGED table, with one-minute buckets and a short cleanup horizon.

create table if not exists private.analytics_rate_limit_secret (
  singleton boolean primary key default true check (singleton),
  pepper uuid not null
);

insert into private.analytics_rate_limit_secret(singleton, pepper)
values (true, pg_catalog.gen_random_uuid())
on conflict (singleton) do nothing;

create unlogged table if not exists private.analytics_ip_rate_limits (
  ip_fingerprint bigint not null,
  window_start timestamptz not null,
  request_count integer not null check (request_count > 0),
  primary key (ip_fingerprint, window_start)
);

create index if not exists analytics_ip_rate_limits_window_idx
  on private.analytics_ip_rate_limits (window_start);

revoke all on table private.analytics_rate_limit_secret from public, anon, authenticated, service_role;
revoke all on table private.analytics_ip_rate_limits from public, anon, authenticated, service_role;

create or replace function public.analytics_ip_rate_limit_pre_request()
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_method text := upper(coalesce(current_setting('request.method', true), ''));
  v_path text := ltrim(coalesce(current_setting('request.path', true), ''), '/');
  v_headers jsonb;
  v_ip_text text;
  v_ip inet;
  v_pepper uuid;
  v_fingerprint bigint;
  v_window_start timestamptz;
  v_count integer;
begin
  -- This hook is global for the Data API, so keep its scope tightly limited.
  if v_method <> 'POST'
    or v_path not in (
      'rpc/track_analytics_event',
      'rpc/track_analytics_event_v2'
    ) then
    return;
  end if;

  v_headers := coalesce(
    nullif(current_setting('request.headers', true), ''),
    '{}'
  )::jsonb;

  -- Supabase documents X-Forwarded-For as the client-IP source for PostgREST.
  -- If the gateway does not supply a valid address, fail open rather than
  -- accidentally disabling analytics for legitimate visitors.
  v_ip_text := btrim(split_part(coalesce(v_headers->>'x-forwarded-for', ''), ',', 1));
  if v_ip_text = '' then
    return;
  end if;

  begin
    v_ip := v_ip_text::inet;
  exception when invalid_text_representation then
    return;
  end;

  select s.pepper
    into v_pepper
    from private.analytics_rate_limit_secret s
   where s.singleton = true;

  if v_pepper is null then
    return;
  end if;

  v_fingerprint := pg_catalog.hashtextextended(v_ip::text || ':' || v_pepper::text, 0);
  v_window_start := date_trunc('minute', clock_timestamp());

  insert into private.analytics_ip_rate_limits (
    ip_fingerprint, window_start, request_count
  )
  values (v_fingerprint, v_window_start, 1)
  on conflict (ip_fingerprint, window_start)
  do update set request_count = private.analytics_ip_rate_limits.request_count + 1
  returning request_count into v_count;

  -- 180 analytics events/minute/IP leaves substantial room for real traffic,
  -- including visitors sharing a household/mobile-carrier IP.
  if v_count > 180 then
    raise sqlstate 'PGRST' using
      message = pg_catalog.json_build_object(
        'message', 'تعداد درخواست‌های آماری بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید.'
      )::text,
      detail = pg_catalog.json_build_object(
        'status', 429,
        'status_text', 'Too Many Requests'
      )::text;
  end if;

  -- Keep only a short operational window; the table contains no raw IPs.
  delete from private.analytics_ip_rate_limits
   where window_start < clock_timestamp() - interval '10 minutes';
end;
$function$;

revoke all on function public.analytics_ip_rate_limit_pre_request() from public, anon, authenticated;
grant execute on function public.analytics_ip_rate_limit_pre_request() to authenticator;

alter role authenticator
  set pgrst.db_pre_request = 'public.analytics_ip_rate_limit_pre_request';

notify pgrst, 'reload config';
