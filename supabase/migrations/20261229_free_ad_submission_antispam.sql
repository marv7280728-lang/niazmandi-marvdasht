-- Free server-side anti-spam for native ad submissions.
-- Keeps guest text-only posting available; rate limits authenticated users and trusted proxy IP headers.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to postgres, service_role;

create table if not exists private.ad_submission_rate_limits (
  scope_key text not null,
  window_seconds integer not null check (window_seconds in (600, 86400)),
  window_start timestamptz not null,
  hit_count integer not null default 0 check (hit_count >= 0),
  primary key (scope_key, window_seconds, window_start)
);
create index if not exists ad_submission_rate_limits_window_idx
  on private.ad_submission_rate_limits (window_start);

create table if not exists private.ad_submission_rate_limit_config (
  id boolean primary key default true check (id),
  pepper text not null
);
insert into private.ad_submission_rate_limit_config (id, pepper)
values (true, md5(gen_random_uuid()::text || clock_timestamp()::text || random()::text))
on conflict (id) do nothing;

alter table private.ad_submission_rate_limits enable row level security;
alter table private.ad_submission_rate_limit_config enable row level security;
revoke all on private.ad_submission_rate_limits from public, anon, authenticated, service_role;
revoke all on private.ad_submission_rate_limit_config from public, anon, authenticated, service_role;

create or replace function private.bump_ad_submission_rate_limit(
  p_scope_key text,
  p_window_seconds integer,
  p_limit integer
) returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_window_start timestamptz;
  v_hits integer;
begin
  if p_scope_key is null or p_scope_key = ''
    or p_window_seconds not in (600, 86400)
    or p_limit < 1 then
    raise exception 'Invalid rate-limit parameters.' using errcode = '22023';
  end if;

  v_window_start := to_timestamp(
    floor(extract(epoch from clock_timestamp()) / p_window_seconds) * p_window_seconds
  );

  insert into private.ad_submission_rate_limits (
    scope_key, window_seconds, window_start, hit_count
  ) values (
    p_scope_key, p_window_seconds, v_window_start, 1
  )
  on conflict (scope_key, window_seconds, window_start)
  do update set hit_count = private.ad_submission_rate_limits.hit_count + 1
  returning hit_count into v_hits;

  if v_hits > p_limit then
    raise exception using
      errcode = 'P0001',
      message = 'AD_RATE_LIMITED';
  end if;
end;
$function$;

create or replace function private.consume_ad_submission_rate_limit()
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_headers jsonb;
  v_ip text;
  v_pepper text;
  v_user_id uuid;
begin
  v_user_id := auth.uid();

  begin
    v_headers := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    v_headers := null;
  end;

  if v_headers is not null then
    v_ip := coalesce(
      nullif(btrim(v_headers ->> 'cf-connecting-ip'), ''),
      nullif(btrim(v_headers ->> 'x-real-ip'), ''),
      nullif(btrim(split_part(coalesce(v_headers ->> 'x-forwarded-for', ''), ',', 1)), '')
    );
  end if;

  if v_ip is not null then
    begin
      v_ip := host(v_ip::inet);
    exception when others then
      v_ip := null;
    end;
  end if;

  if v_user_id is not null then
    perform private.bump_ad_submission_rate_limit('user:' || v_user_id::text, 600, 4);
    perform private.bump_ad_submission_rate_limit('user:' || v_user_id::text, 86400, 15);
  end if;

  if v_ip is not null then
    select c.pepper into v_pepper
    from private.ad_submission_rate_limit_config c
    where c.id = true;

    perform private.bump_ad_submission_rate_limit(
      'ip:' || md5(v_pepper || ':' || v_ip), 600, 8
    );
    perform private.bump_ad_submission_rate_limit(
      'ip:' || md5(v_pepper || ':' || v_ip), 86400, 30
    );
  end if;

  -- Keep the private counter table bounded without storing raw IP addresses.
  delete from private.ad_submission_rate_limits
  where window_start < clock_timestamp() - interval '2 days';
end;
$function$;

revoke all on function private.bump_ad_submission_rate_limit(text, integer, integer)
  from public, anon, authenticated, service_role;
revoke all on function private.consume_ad_submission_rate_limit()
  from public, anon, authenticated, service_role;

create or replace function public.submit_ad(
  p_title text, p_category text, p_price text, p_area text,
  p_description text, p_seller text, p_phone text, p_icon text, p_details jsonb
) returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  new_id uuid;
begin
  perform private.consume_ad_submission_rate_limit();

  if char_length(trim(coalesce(p_title,''))) not between 3 and 70
    or char_length(trim(coalesce(p_seller,''))) not between 2 and 60
    or coalesce(p_phone,'') !~ '^09[0-9]{9}$'
    or p_category not in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر')
    or jsonb_typeof(coalesce(p_details,'{}'::jsonb)) <> 'object'
    or pg_column_size(coalesce(p_details,'{}'::jsonb)) > 8192 then
    raise exception 'اطلاعات آگهی معتبر نیست.' using errcode='22023';
  end if;

  insert into public.ads(
    title,category,price,area,description,seller,phone,icon,status,details,owner_id
  )
  values(
    trim(p_title),p_category,
    left(coalesce(nullif(trim(p_price),''),'توافقی'),32),
    left(coalesce(nullif(trim(p_area),''),'مرودشت'),80),
    left(coalesce(p_description,''),700),trim(p_seller),p_phone,
    coalesce(nullif(p_icon,''),'📦'),'pending',
    coalesce(p_details,'{}'::jsonb),auth.uid()
  ) returning id into new_id;

  return new_id;
end;
$function$;

create or replace function public.submit_ad_guarded(
  p_title text, p_category text, p_price text, p_area text,
  p_description text, p_seller text, p_phone text, p_icon text,
  p_details jsonb, p_website text, p_form_started_at timestamptz
) returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if nullif(btrim(coalesce(p_website, '')), '') is not null then
    raise exception using errcode = 'P0001', message = 'AD_SUBMISSION_REJECTED';
  end if;

  if p_form_started_at is null
    or p_form_started_at > clock_timestamp() + interval '30 seconds'
    or clock_timestamp() - p_form_started_at < interval '2 seconds' then
    raise exception using errcode = 'P0001', message = 'AD_SUBMISSION_REJECTED';
  end if;

  return public.submit_ad(
    p_title, p_category, p_price, p_area, p_description,
    p_seller, p_phone, p_icon, p_details
  );
end;
$function$;

revoke all on function public.submit_ad_guarded(
  text, text, text, text, text, text, text, text, jsonb, text, timestamptz
) from public;
grant execute on function public.submit_ad_guarded(
  text, text, text, text, text, text, text, text, jsonb, text, timestamptz
) to anon, authenticated, service_role;

