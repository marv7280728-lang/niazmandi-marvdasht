-- LIVE APPLICATION SCHEMA SNAPSHOT
-- Generated from Supabase project mtelrdfxpwokijvbijot on 2026-12-29.
-- Schema-only: no ads, user records, messages, analytics events, storage objects, Vault secrets, or auth.users rows are included.
-- Run ONLY against a fresh Supabase project with the standard auth/storage schemas provisioned.
-- Do NOT run against the existing production project.
-- Review supabase/bootstrap/README.md before applying.

begin;
set local search_path = public, extensions;

create schema if not exists extensions;
create schema if not exists private;
create extension if not exists pg_net with schema extensions;
create extension if not exists supabase_vault with schema vault;

grant usage on schema public to anon, authenticated, service_role;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to postgres, service_role;


-- Tables (columns first; constraints are added after every table exists)

create table if not exists private.ad_submission_rate_limit_config (
  id boolean default true not null,
  pepper text not null
);

create table if not exists private.ad_submission_rate_limits (
  scope_key text not null,
  window_seconds integer not null,
  window_start timestamp with time zone not null,
  hit_count integer default 0 not null
);

create table if not exists public.ad_auto_moderation_log (
  id bigint generated always as identity not null,
  ad_id uuid not null,
  action text not null,
  reason text not null,
  created_at timestamp with time zone default now() not null
);

create table if not exists public.ad_conversations (
  id uuid default gen_random_uuid() not null,
  ad_id uuid not null,
  buyer_id uuid not null,
  seller_id uuid not null,
  created_at timestamp with time zone default now() not null,
  last_message_at timestamp with time zone default now() not null
);

create table if not exists public.ad_messages (
  id uuid default gen_random_uuid() not null,
  conversation_id uuid not null,
  sender_id uuid not null,
  body text not null,
  created_at timestamp with time zone default now() not null,
  read_at timestamp with time zone
);

create table if not exists public.ad_reports (
  id uuid default gen_random_uuid() not null,
  ad_id uuid not null,
  reporter_id uuid,
  reason text not null,
  description text default ''::text not null,
  status text default 'pending'::text not null,
  admin_note text default ''::text not null,
  created_at timestamp with time zone default now() not null
);

create table if not exists public.ads (
  id uuid default gen_random_uuid() not null,
  title text not null,
  category text not null,
  price text default 'توافقی'::text not null,
  area text default 'مرودشت'::text not null,
  description text default ''::text not null,
  seller text not null,
  phone text,
  icon text default '📦'::text not null,
  status text default 'pending'::text not null,
  created_at timestamp with time zone default now() not null,
  details jsonb default '{}'::jsonb not null,
  image_paths text[] default '{}'::text[] not null,
  owner_id uuid,
  source text default 'native'::text not null,
  external_id text,
  source_url text,
  source_updated_at timestamp with time zone,
  expires_at timestamp with time zone,
  source_sync_managed boolean default false not null,
  published_at timestamp with time zone,
  contact_consent boolean default false not null,
  contact_consent_at timestamp with time zone,
  contact_consent_by uuid,
  contact_consent_source text
);

create table if not exists public.analytics_events (
  id bigint generated always as identity not null,
  event_type text not null,
  ad_id uuid,
  session_id uuid not null,
  created_at timestamp with time zone default now() not null
);

create table if not exists public.divar_sync_category_progress (
  run_id uuid not null,
  page_index integer not null,
  items jsonb default '[]'::jsonb not null,
  next_offset integer default 0 not null,
  scanned_count integer default 0 not null,
  complete boolean default false not null,
  updated_at timestamp with time zone default now() not null
);

create table if not exists public.divar_sync_runs (
  run_id uuid not null,
  started_at timestamp with time zone not null,
  completed_categories integer[] default '{}'::integer[] not null,
  has_errors boolean default false not null,
  finalized_at timestamp with time zone,
  category_scanned integer[] default ARRAY[0, 0, 0, 0, 0, 0, 0, 0, 0] not null,
  cleanup_skipped_reason text
);

create table if not exists public.webpush_subscriptions (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  endpoint text not null,
  keys jsonb not null,
  expiration_time bigint,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);


-- Constraints

alter table private.ad_submission_rate_limit_config add constraint ad_submission_rate_limit_config_id_check CHECK (id);
alter table private.ad_submission_rate_limit_config add constraint ad_submission_rate_limit_config_pkey PRIMARY KEY (id);
alter table private.ad_submission_rate_limits add constraint ad_submission_rate_limits_hit_count_check CHECK (hit_count >= 0);
alter table private.ad_submission_rate_limits add constraint ad_submission_rate_limits_pkey PRIMARY KEY (scope_key, window_seconds, window_start);
alter table private.ad_submission_rate_limits add constraint ad_submission_rate_limits_window_seconds_check CHECK (window_seconds = ANY (ARRAY[600, 86400]));
alter table public.ad_auto_moderation_log add constraint ad_auto_moderation_log_action_check CHECK (action = 'approved'::text);
alter table public.ad_auto_moderation_log add constraint ad_auto_moderation_log_ad_id_fkey FOREIGN KEY (ad_id) REFERENCES ads(id) ON DELETE CASCADE;
alter table public.ad_auto_moderation_log add constraint ad_auto_moderation_log_pkey PRIMARY KEY (id);
alter table public.ad_conversations add constraint ad_conversations_ad_id_buyer_id_key UNIQUE (ad_id, buyer_id);
alter table public.ad_conversations add constraint ad_conversations_ad_id_fkey FOREIGN KEY (ad_id) REFERENCES ads(id) ON DELETE CASCADE;
alter table public.ad_conversations add constraint ad_conversations_buyer_id_fkey FOREIGN KEY (buyer_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.ad_conversations add constraint ad_conversations_check CHECK (buyer_id <> seller_id);
alter table public.ad_conversations add constraint ad_conversations_pkey PRIMARY KEY (id);
alter table public.ad_conversations add constraint ad_conversations_seller_id_fkey FOREIGN KEY (seller_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.ad_messages add constraint ad_messages_body_check CHECK (char_length(body) >= 1 AND char_length(body) <= 2000);
alter table public.ad_messages add constraint ad_messages_conversation_id_fkey FOREIGN KEY (conversation_id) REFERENCES ad_conversations(id) ON DELETE CASCADE;
alter table public.ad_messages add constraint ad_messages_pkey PRIMARY KEY (id);
alter table public.ad_messages add constraint ad_messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.ad_reports add constraint ad_reports_ad_id_fkey FOREIGN KEY (ad_id) REFERENCES ads(id) ON DELETE CASCADE;
alter table public.ad_reports add constraint ad_reports_description_check CHECK (char_length(description) <= 500);
alter table public.ad_reports add constraint ad_reports_pkey PRIMARY KEY (id);
alter table public.ad_reports add constraint ad_reports_reason_check CHECK (reason = ANY (ARRAY['اطلاعات نادرست'::text, 'آگهی تکراری'::text, 'کلاهبرداری یا مورد مشکوک'::text, 'محتوای نامناسب'::text, 'سایر'::text]));
alter table public.ad_reports add constraint ad_reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table public.ad_reports add constraint ad_reports_status_check CHECK (status = ANY (ARRAY['pending'::text, 'reviewed'::text, 'dismissed'::text]));
alter table public.ads add constraint ads_area_length CHECK (char_length(area) <= 80);
alter table public.ads add constraint ads_category_allowed CHECK (category = ANY (ARRAY['املاک'::text, 'خودرو و موتور'::text, 'استخدام'::text, 'خانه و زندگی'::text, 'موبایل و دیجیتال'::text, 'خدمات'::text, 'کشاورزی'::text, 'خرید و فروش'::text, 'سایر'::text]));
alter table public.ads add constraint ads_contact_consent_by_fkey FOREIGN KEY (contact_consent_by) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table public.ads add constraint ads_contact_consent_requires_phone CHECK (contact_consent = false OR phone ~ '^09[0-9]{9}$'::text);
alter table public.ads add constraint ads_description_length CHECK (char_length(description) <= 700);
alter table public.ads add constraint ads_details_object CHECK (jsonb_typeof(details) = 'object'::text AND pg_column_size(details) <= 8192);
alter table public.ads add constraint ads_external_source_fields CHECK (source = 'native'::text AND external_id IS NULL OR source = 'divar'::text AND external_id IS NOT NULL AND length(TRIM(BOTH FROM external_id)) >= 1 AND length(TRIM(BOTH FROM external_id)) <= 200 AND source_url ~ '^https://(www\.)?divar\.ir/'::text);
alter table public.ads add constraint ads_image_paths_limit CHECK (cardinality(image_paths) <= 5);
alter table public.ads add constraint ads_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table public.ads add constraint ads_phone_check CHECK (phone ~ '^09[0-9]{9}$'::text);
alter table public.ads add constraint ads_phone_format CHECK (phone ~ '^09[0-9]{9}$'::text);
alter table public.ads add constraint ads_pkey PRIMARY KEY (id);
alter table public.ads add constraint ads_price_length CHECK (char_length(price) <= 32);
alter table public.ads add constraint ads_seller_length CHECK (char_length(seller) >= 2 AND char_length(seller) <= 60);
alter table public.ads add constraint ads_source_allowed CHECK (source = ANY (ARRAY['native'::text, 'divar'::text]));
alter table public.ads add constraint ads_source_external_id_key UNIQUE (source, external_id);
alter table public.ads add constraint ads_status_allowed CHECK (status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text, 'sold'::text]));
alter table public.ads add constraint ads_title_check CHECK (char_length(title) >= 3 AND char_length(title) <= 70);
alter table public.ads add constraint ads_title_length CHECK (char_length(title) >= 3 AND char_length(title) <= 70);
alter table public.analytics_events add constraint analytics_events_ad_id_fkey FOREIGN KEY (ad_id) REFERENCES ads(id) ON DELETE SET NULL;
alter table public.analytics_events add constraint analytics_events_event_type_check CHECK (event_type = ANY (ARRAY['page_view'::text, 'ad_view'::text, 'contact_click'::text, 'whatsapp_click'::text, 'search'::text, 'favorite'::text, 'heartbeat'::text]));
alter table public.analytics_events add constraint analytics_events_pkey PRIMARY KEY (id);
alter table public.divar_sync_category_progress add constraint divar_sync_category_progress_items_check CHECK (jsonb_typeof(items) = 'array'::text);
alter table public.divar_sync_category_progress add constraint divar_sync_category_progress_next_offset_check CHECK (next_offset >= 0);
alter table public.divar_sync_category_progress add constraint divar_sync_category_progress_page_index_check CHECK (page_index >= 0 AND page_index <= 8);
alter table public.divar_sync_category_progress add constraint divar_sync_category_progress_pkey PRIMARY KEY (run_id, page_index);
alter table public.divar_sync_category_progress add constraint divar_sync_category_progress_run_id_fkey FOREIGN KEY (run_id) REFERENCES divar_sync_runs(run_id) ON DELETE CASCADE;
alter table public.divar_sync_category_progress add constraint divar_sync_category_progress_scanned_count_check CHECK (scanned_count >= 0);
alter table public.divar_sync_runs add constraint divar_sync_runs_pkey PRIMARY KEY (run_id);
alter table public.webpush_subscriptions add constraint webpush_subscriptions_endpoint_check CHECK (endpoint ~ '^https://'::text);
alter table public.webpush_subscriptions add constraint webpush_subscriptions_endpoint_key UNIQUE (endpoint);
alter table public.webpush_subscriptions add constraint webpush_subscriptions_keys_check CHECK (jsonb_typeof(keys) = 'object'::text AND keys ? 'p256dh'::text AND keys ? 'auth'::text);
alter table public.webpush_subscriptions add constraint webpush_subscriptions_pkey PRIMARY KEY (id);
alter table public.webpush_subscriptions add constraint webpush_subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


-- Indexes

CREATE INDEX IF NOT EXISTS ad_submission_rate_limits_window_idx ON private.ad_submission_rate_limits USING btree (window_start);
CREATE INDEX IF NOT EXISTS ad_auto_moderation_log_ad_created_idx ON public.ad_auto_moderation_log USING btree (ad_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ad_conversations_buyer_idx ON public.ad_conversations USING btree (buyer_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS ad_conversations_seller_idx ON public.ad_conversations USING btree (seller_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS ad_messages_conversation_idx ON public.ad_messages USING btree (conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ad_messages_sender_id ON public.ad_messages USING btree (sender_id);
CREATE INDEX IF NOT EXISTS ad_reports_pending_idx ON public.ad_reports USING btree (created_at DESC) WHERE (status = 'pending'::text);
CREATE INDEX IF NOT EXISTS idx_ad_reports_ad_id ON public.ad_reports USING btree (ad_id);
CREATE INDEX IF NOT EXISTS idx_ad_reports_reporter_id ON public.ad_reports USING btree (reporter_id);
CREATE INDEX IF NOT EXISTS ads_approved_expiry_idx ON public.ads USING btree (expires_at) WHERE (status = 'approved'::text);
CREATE UNIQUE INDEX IF NOT EXISTS ads_external_source_id_uidx ON public.ads USING btree (source, external_id) WHERE (external_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS ads_owner_created_idx ON public.ads USING btree (owner_id, created_at DESC) WHERE (owner_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS ads_public_feed_idx ON public.ads USING btree (created_at DESC) WHERE (status = 'approved'::text);
CREATE INDEX IF NOT EXISTS ads_published_feed_idx ON public.ads USING btree (published_at DESC NULLS LAST) WHERE (status = 'approved'::text);
CREATE INDEX IF NOT EXISTS idx_ads_contact_consent_by ON public.ads USING btree (contact_consent_by) WHERE (contact_consent_by IS NOT NULL);
CREATE INDEX IF NOT EXISTS analytics_events_ad_idx ON public.analytics_events USING btree (ad_id, created_at DESC) WHERE (ad_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS analytics_events_created_idx ON public.analytics_events USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS analytics_events_type_created_idx ON public.analytics_events USING btree (event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_webpush_subscriptions_user_id ON public.webpush_subscriptions USING btree (user_id);


-- Row-level security

alter table "private"."ad_submission_rate_limit_config" enable row level security;
alter table "private"."ad_submission_rate_limits" enable row level security;
alter table "public"."ad_auto_moderation_log" enable row level security;
alter table "public"."ad_conversations" enable row level security;
alter table "public"."ad_messages" enable row level security;
alter table "public"."ad_reports" enable row level security;
alter table "public"."ads" enable row level security;
alter table "public"."analytics_events" enable row level security;
alter table "public"."divar_sync_category_progress" enable row level security;
alter table "public"."divar_sync_runs" enable row level security;
alter table "public"."webpush_subscriptions" enable row level security;


-- Functions

CREATE OR REPLACE FUNCTION private.bump_ad_submission_rate_limit(p_scope_key text, p_window_seconds integer, p_limit integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$

CREATE OR REPLACE FUNCTION private.consume_ad_submission_rate_limit()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$

CREATE OR REPLACE FUNCTION public.admin_analytics(p_from timestamp with time zone DEFAULT (now() - '7 days'::interval), p_to timestamp with time zone DEFAULT now(), p_bucket text DEFAULT 'day'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_from timestamptz:=coalesce(p_from,now()-interval '7 days'); v_to timestamptz:=coalesce(p_to,now()); v_bucket text:=case when p_bucket='hour' then 'hour' else 'day' end; result jsonb;
begin
 if not public.is_admin() then raise exception 'دسترسی مدیر لازم است.' using errcode='42501'; end if;
 if v_to<=v_from or v_to-v_from>interval '93 days' then raise exception 'بازه زمانی معتبر نیست (حداکثر ۹۳ روز).' using errcode='22023'; end if;
 select jsonb_build_object(
 'totals',jsonb_build_object(
 'page_views',(select count(*) from public.analytics_events where event_type='page_view' and created_at>=v_from and created_at<v_to),
 'ad_views',(select count(*) from public.analytics_events where event_type='ad_view' and created_at>=v_from and created_at<v_to),
 'contact_clicks',(select count(*) from public.analytics_events where event_type='contact_click' and created_at>=v_from and created_at<v_to),
 'whatsapp_clicks',(select count(*) from public.analytics_events where event_type='whatsapp_click' and created_at>=v_from and created_at<v_to),
 'searches',(select count(*) from public.analytics_events where event_type='search' and created_at>=v_from and created_at<v_to),
 'favorites',(select count(*) from public.analytics_events where event_type='favorite' and created_at>=v_from and created_at<v_to),
 'unique_visitors',(select count(distinct session_id) from public.analytics_events where created_at>=v_from and created_at<v_to),
 'active_now',(select count(distinct session_id) from public.analytics_events where event_type='heartbeat' and created_at>=now()-interval '2 minutes'),
 'registered_users',(select count(*) from auth.users where created_at>=v_from and created_at<v_to)),
 'series',coalesce((select jsonb_agg(jsonb_build_object('bucket',g.t,'page_views',coalesce(x.page_views,0),'ad_views',coalesce(x.ad_views,0),'contact_clicks',coalesce(x.contact_clicks,0)) order by g.t) from generate_series(date_trunc(v_bucket,v_from),date_trunc(v_bucket,v_to),case when v_bucket='hour' then interval '1 hour' else interval '1 day' end) g(t) left join (select date_trunc(v_bucket,created_at) bucket,count(*) filter(where event_type='page_view') page_views,count(*) filter(where event_type='ad_view') ad_views,count(*) filter(where event_type='contact_click') contact_clicks from public.analytics_events where created_at>=v_from and created_at<v_to group by 1) x on x.bucket=g.t),'[]'::jsonb),
 'top_ads',coalesce((select jsonb_agg(z) from (select a.id,a.title,a.category,count(*) filter(where e.event_type='ad_view') as views,count(*) filter(where e.event_type='contact_click') as contacts,count(*) filter(where e.event_type='whatsapp_click') as whatsapp from public.analytics_events e join public.ads a on a.id=e.ad_id where e.created_at>=v_from and e.created_at<v_to and e.event_type in ('ad_view','contact_click','whatsapp_click') group by a.id,a.title,a.category order by views desc,contacts desc limit 8) z),'[]'::jsonb),
 'categories',coalesce((select jsonb_agg(z) from (select a.category,count(*) as views from public.analytics_events e join public.ads a on a.id=e.ad_id where e.event_type='ad_view' and e.created_at>=v_from and e.created_at<v_to group by a.category order by views desc limit 9) z),'[]'::jsonb)
 ) into result; return result;
end; $function$

CREATE OR REPLACE FUNCTION public.admin_resolve_ad_report(p_report_id uuid, p_status text, p_note text DEFAULT ''::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.is_admin() then raise exception 'دسترسی مدیر لازم است.' using errcode='42501'; end if;
  if p_status not in ('reviewed','dismissed') then raise exception 'وضعیت معتبر نیست.' using errcode='22023'; end if;
  update public.ad_reports set status=p_status,admin_note=left(coalesce(p_note,''),500)
  where id=p_report_id;
  return found;
end;
$function$

CREATE OR REPLACE FUNCTION public.attach_ad_images(p_ad_id uuid, p_paths text[])
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  n integer;
begin
  if auth.uid() is null then
    raise exception 'برای افزودن تصویر ابتدا وارد حساب شوید.' using errcode = '42501';
  end if;

  n := coalesce(cardinality(p_paths), 0);
  if n > 5 then
    raise exception 'حداکثر ۵ تصویر مجاز است.' using errcode = '22023';
  end if;

  if exists(
    select 1
    from unnest(coalesce(p_paths, '{}'::text[])) as p
    where p !~ ('^' || p_ad_id::text || '/[A-Za-z0-9_-]+\.(webp|jpg|jpeg|png)$')
  ) then
    raise exception 'مسیر تصویر معتبر نیست.' using errcode = '22023';
  end if;

  if exists(
    select 1
    from unnest(coalesce(p_paths, '{}'::text[])) as p
    where not exists(
      select 1
      from storage.objects o
      where o.bucket_id = 'ad-images'
        and o.name = p
    )
  ) then
    raise exception 'یکی از تصاویر بارگذاری نشده است.' using errcode = 'P0002';
  end if;

  update public.ads
  set image_paths = coalesce(p_paths, '{}'::text[])
  where id = p_ad_id
    and status = 'pending'
    and owner_id = auth.uid();

  if not found then
    raise exception 'فقط صاحب حساب آگهی در انتظار بررسی می‌تواند تصاویر را ثبت کند.' using errcode = '42501';
  end if;

  return true;
end;
$function$

CREATE OR REPLACE FUNCTION public.auto_approve_pending_ads(p_limit integer DEFAULT 50)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  candidate record;
  approved_count integer := 0;
  checked_count integer := 0;
  approval_reason text := 'مجوز کتبی پشتیبانی دیوار؛ واردشده از همگام‌ساز مرودشت یا ثبت‌شده با تأیید صریح صاحب آگهی.';
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'این عملیات فقط برای زمان‌بند مورد اعتماد مجاز است.' using errcode='42501';
  end if;

  for candidate in
    select a.id
    from public.ads a
    where a.status='pending'
      and a.created_at >= now()-interval '14 days'
      and a.source='divar'
      and a.external_id is not null
      and a.source_url ~ '^https://(www\.)?divar\.ir/v/[^/?#]+/[^/?#]+$'
      and regexp_replace(a.source_url,'^https://(www\.)?divar\.ir/v/[^/?#]+/','')=a.external_id
      and (
        a.source_sync_managed is true
        or (
          a.source_sync_managed is false
          and a.owner_id is not null
          and a.details->>'اجازه انتشار'='تأیید توسط ارسال‌کننده'
          and coalesce(a.phone,'') ~ '^09[0-9]{9}$'
        )
      )
      and char_length(trim(a.title)) between 3 and 70
      and a.category in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر')
      and char_length(trim(a.area)) between 2 and 80
      and char_length(trim(a.seller)) between 2 and 60
      and char_length(trim(coalesce(a.description,''))) >= 20
      and jsonb_typeof(coalesce(a.details,'{}'::jsonb))='object'
      and not exists (select 1 from public.ad_reports r where r.ad_id=a.id)
      and not exists (
        select 1 from public.ads other
        where other.id<>a.id
          and other.status in ('pending','approved')
          and other.created_at >= now()-interval '30 days'
          and (
            (a.phone is not null and other.phone=a.phone
              and lower(regexp_replace(trim(other.title),'[[:space:][:punct:]]','','g'))
                  = lower(regexp_replace(trim(a.title),'[[:space:][:punct:]]','','g')))
            or
            (a.source_sync_managed is true
              and other.source='divar' and other.source_sync_managed is true
              and lower(regexp_replace(trim(other.title),'[[:space:][:punct:]]','','g'))
                  = lower(regexp_replace(trim(a.title),'[[:space:][:punct:]]','','g'))
              and lower(trim(coalesce(other.area,'')))=lower(trim(coalesce(a.area,''))))
          )
      )
    order by a.created_at asc
    limit greatest(1,least(coalesce(p_limit,50),100))
    for update of a skip locked
  loop
    checked_count := checked_count + 1;
    update public.ads set status='approved'
    where id=candidate.id and status='pending';
    if found then
      insert into public.ad_auto_moderation_log(ad_id,action,reason)
      values(candidate.id,'approved',approval_reason);
      approved_count := approved_count + 1;
    end if;
  end loop;

  return jsonb_build_object(
    'checked',checked_count,
    'approved',approved_count,
    'policy','written_divar_support_authorization_for_trusted_sync_or_owner_consented_divar_ads',
    'manual_review_required_for_other_sources',true
  );
end;
$function$

CREATE OR REPLACE FUNCTION public.can_upload_ad_image(object_name text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists(
    select 1
    from public.ads a
    where a.id::text = split_part(object_name, '/', 1)
      and a.status = 'pending'
      and (
        a.owner_id = auth.uid()
        or (
          auth.uid() is not null
          and coalesce((auth.jwt()->'app_metadata'->>'role') = 'admin', false)
        )
      )
      and object_name ~ ('^' || a.id::text || '/[A-Za-z0-9_-]+\.(webp|jpg|jpeg|png)$')
  );
$function$

CREATE OR REPLACE FUNCTION public.dispatch_ad_message_webpush()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_recipient uuid;
  v_config jsonb;
begin
  select case
    when c.buyer_id = new.sender_id then c.seller_id
    when c.seller_id = new.sender_id then c.buyer_id
    else null
  end
  into v_recipient
  from public.ad_conversations c
  where c.id = new.conversation_id;

  if v_recipient is null then
    return new;
  end if;

  if not exists (
    select 1 from public.webpush_subscriptions s where s.user_id = v_recipient
  ) then
    return new;
  end if;

  select decrypted_secret::jsonb
    into v_config
    from vault.decrypted_secrets
   where name = 'marvdasht_webpush_config'
   limit 1;

  if v_config is null
     or coalesce(v_config->>'webhook_secret', '') = ''
     or coalesce(v_config->>'project_url', '') = '' then
    return new;
  end if;

  perform net.http_post(
    url := rtrim(v_config->>'project_url', '/') || '/functions/v1/webpush',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', v_config->>'publishable_key',
      'x-webhook-secret', v_config->>'webhook_secret'
    ),
    body := jsonb_build_object(
      'action', 'deliver',
      'message_id', new.id,
      'recipient_id', v_recipient
    ),
    timeout_milliseconds := 5000
  );

  return new;
end;
$function$

CREATE OR REPLACE FUNCTION public.edit_own_ad(p_ad_id uuid, p_title text, p_category text, p_price text, p_area text, p_description text, p_seller text, p_phone text, p_details jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if auth.uid() is null then
    raise exception 'ابتدا وارد حساب شوید.' using errcode = '42501';
  end if;

  if char_length(trim(coalesce(p_title, ''))) not between 3 and 70
    or char_length(trim(coalesce(p_seller, ''))) not between 2 and 60
    or coalesce(p_phone, '') !~ '^09[0-9]{9}$'
    or p_category not in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر')
    or jsonb_typeof(coalesce(p_details, '{}'::jsonb)) <> 'object'
    or pg_column_size(coalesce(p_details, '{}'::jsonb)) > 8192 then
    raise exception 'اطلاعات آگهی معتبر نیست.' using errcode = '22023';
  end if;

  update public.ads
  set
    title = trim(p_title),
    category = p_category,
    icon = case p_category
      when 'املاک' then '🏠'
      when 'خودرو و موتور' then '🚗'
      when 'استخدام' then '💼'
      when 'خانه و زندگی' then '🛋️'
      when 'موبایل و دیجیتال' then '📱'
      when 'خدمات' then '🧰'
      when 'کشاورزی' then '🌱'
      when 'خرید و فروش' then '🛍️'
      else '📦'
    end,
    price = left(coalesce(nullif(trim(p_price), ''), 'توافقی'), 32),
    area = left(coalesce(nullif(trim(p_area), ''), 'مرودشت'), 80),
    description = left(coalesce(p_description, ''), 700),
    seller = trim(p_seller),
    phone = p_phone,
    details = coalesce(p_details, '{}'::jsonb),
    status = 'pending'
  where id = p_ad_id
    and owner_id = auth.uid()
    and status in ('pending', 'rejected', 'approved');

  if not found then
    raise exception 'آگهی متعلق به این حساب نیست یا قابل ویرایش نیست.' using errcode = '42501';
  end if;

  return true;
end;
$function$

CREATE OR REPLACE FUNCTION public.enforce_divar_contact_consent()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if new.source <> 'divar' then
    return new;
  end if;

  if coalesce(new.source_sync_managed, false) = true then
    if coalesce(new.phone, '') ~ '^09[0-9]{9}$'
       and new.contact_consent is true
       and new.contact_consent_source = 'divar_support_authorization' then
      new.contact_consent_at := coalesce(new.contact_consent_at, now());
      new.contact_consent_by := null;
    else
      new.contact_consent := false;
      new.contact_consent_at := null;
      new.contact_consent_by := null;
      new.contact_consent_source := null;
    end if;
    return new;
  end if;

  if coalesce(new.phone, '') !~ '^09[0-9]{9}$' then
    new.contact_consent := false;
    new.contact_consent_at := null;
    new.contact_consent_by := null;
    new.contact_consent_source := null;
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.details->>'اجازه انتشار' = 'تأیید توسط ارسال‌کننده' then
      new.contact_consent := true;
      new.contact_consent_at := now();
      new.contact_consent_by := auth.uid();
      new.contact_consent_source := 'owner_submitted_divar';
    else
      new.contact_consent := false;
      new.contact_consent_at := null;
      new.contact_consent_by := null;
      new.contact_consent_source := null;
    end if;
    return new;
  end if;

  if new.phone is distinct from old.phone
     or new.contact_consent is distinct from old.contact_consent then
    if new.contact_consent = true then
      new.contact_consent_at := now();
      new.contact_consent_by := auth.uid();
      new.contact_consent_source := 'admin_confirmed_owner_permission';
    else
      new.contact_consent_at := null;
      new.contact_consent_by := null;
      new.contact_consent_source := null;
    end if;
  end if;

  return new;
end;
$function$

CREATE OR REPLACE FUNCTION public.get_webpush_config()
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select decrypted_secret::jsonb
    from vault.decrypted_secrets
   where name = 'marvdasht_webpush_config'
   limit 1;
$function$

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce((auth.jwt()->'app_metadata'->>'role')='admin',false);
$function$

CREATE OR REPLACE FUNCTION public.mark_ad_messages_read(p_conversation_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n integer;
begin
  if auth.uid() is null or not exists(select 1 from public.ad_conversations
    where id=p_conversation_id and (buyer_id=auth.uid() or seller_id=auth.uid())) then
    raise exception 'گفت‌وگو در دسترس نیست.' using errcode='42501';
  end if;
  update public.ad_messages set read_at=now()
  where conversation_id=p_conversation_id and sender_id<>auth.uid() and read_at is null;
  get diagnostics n=row_count;
  return n;
end;
$function$

CREATE OR REPLACE FUNCTION public.mark_own_ad_sold(p_ad_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  update public.ads
  set status='sold'
  where id=p_ad_id and owner_id=auth.uid() and status='approved';

  if not found then
    raise exception 'آگهی منتشرشده متعلق به این حساب پیدا نشد.' using errcode='42501';
  end if;
  return true;
end;
$function$

CREATE OR REPLACE FUNCTION public.open_ad_conversation(p_ad_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare cid uuid; sid uuid;
begin
  if auth.uid() is null then raise exception 'برای ارسال پیام ابتدا وارد حساب شوید.' using errcode='42501'; end if;
  select owner_id into sid from public.ads where id=p_ad_id and status='approved';
  if sid is null then raise exception 'فروشنده این آگهی حساب کاربری فعال ندارد.' using errcode='P0002'; end if;
  if sid=auth.uid() then raise exception 'نمی‌توانید به آگهی خودتان پیام بدهید.' using errcode='22023'; end if;
  insert into public.ad_conversations(ad_id,buyer_id,seller_id)
  values(p_ad_id,auth.uid(),sid)
  on conflict(ad_id,buyer_id) do update
    set last_message_at=public.ad_conversations.last_message_at
  returning id into cid;
  return cid;
end;
$function$

CREATE OR REPLACE FUNCTION public.send_ad_message(p_conversation_id uuid, p_body text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare mid uuid;
begin
  if auth.uid() is null then raise exception 'ابتدا وارد حساب شوید.' using errcode='42501'; end if;
  if char_length(trim(coalesce(p_body,''))) not between 1 and 2000 then
    raise exception 'متن پیام باید بین ۱ تا ۲۰۰۰ نویسه باشد.' using errcode='22023';
  end if;
  if not exists(select 1 from public.ad_conversations
    where id=p_conversation_id and (buyer_id=auth.uid() or seller_id=auth.uid())) then
    raise exception 'گفت‌وگو در دسترس نیست.' using errcode='42501';
  end if;
  if (select count(*) from public.ad_messages
    where sender_id=auth.uid() and created_at>now()-interval '1 minute')>=10 then
    raise exception 'برای جلوگیری از هرزنامه، کمی بعد دوباره پیام بدهید.' using errcode='P0001';
  end if;
  insert into public.ad_messages(conversation_id,sender_id,body)
  values(p_conversation_id,auth.uid(),trim(p_body))
  returning id into mid;
  update public.ad_conversations set last_message_at=now() where id=p_conversation_id;
  return mid;
end;
$function$

CREATE OR REPLACE FUNCTION public.set_ad_published_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if new.status = 'approved' then
    if tg_op = 'INSERT' then new.published_at := coalesce(new.published_at, now());
    elsif old.status is distinct from 'approved' then new.published_at := now();
    else new.published_at := coalesce(old.published_at, new.published_at, now());
    end if;
  else new.published_at := null;
  end if;
  return new;
end;
$function$

CREATE OR REPLACE FUNCTION public.submit_ad_guarded(p_title text, p_category text, p_price text, p_area text, p_description text, p_seller text, p_phone text, p_icon text, p_details jsonb, p_website text, p_form_started_at timestamp with time zone)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$

CREATE OR REPLACE FUNCTION public.submit_ad_report(p_ad_id uuid, p_reason text, p_description text DEFAULT ''::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare rid uuid;
begin
  if auth.uid() is null then raise exception 'برای گزارش آگهی ابتدا وارد حساب شوید.' using errcode='42501'; end if;
  if p_reason not in ('اطلاعات نادرست','آگهی تکراری','کلاهبرداری یا مورد مشکوک','محتوای نامناسب','سایر')
    or char_length(coalesce(p_description,''))>500 then
    raise exception 'گزارش معتبر نیست.' using errcode='22023';
  end if;
  if not exists(select 1 from public.ads where id=p_ad_id and status='approved') then
    raise exception 'آگهی منتشرشده پیدا نشد.' using errcode='P0002';
  end if;
  if exists(select 1 from public.ad_reports
    where ad_id=p_ad_id and reporter_id=auth.uid()
      and created_at>now()-interval '24 hours') then
    raise exception 'برای این آگهی در ۲۴ ساعت گذشته گزارش ثبت کرده‌اید.' using errcode='23505';
  end if;
  insert into public.ad_reports(ad_id,reporter_id,reason,description)
  values(p_ad_id,auth.uid(),p_reason,left(coalesce(p_description,''),500))
  returning id into rid;
  return rid;
end;
$function$

CREATE OR REPLACE FUNCTION public.submit_ad(p_title text, p_category text, p_price text, p_area text, p_description text, p_seller text, p_phone text, p_icon text, p_details jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$

CREATE OR REPLACE FUNCTION public.submit_ad(p_title text, p_category text, p_price text, p_area text, p_description text, p_seller text, p_phone text, p_icon text)
 RETURNS uuid
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select public.submit_ad(
    p_title,p_category,p_price,p_area,p_description,p_seller,p_phone,p_icon,'{}'::jsonb
  );
$function$

CREATE OR REPLACE FUNCTION public.submit_divar_owner_ad(p_title text, p_category text, p_price text, p_area text, p_description text, p_seller text, p_phone text, p_icon text, p_details jsonb, p_divar_url text, p_owner_consent boolean)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  new_id uuid;
  clean_url text;
  external_token text;
begin
  clean_url := split_part(split_part(trim(coalesce(p_divar_url,'')), '#', 1), '?', 1);
  external_token := regexp_replace(rtrim(clean_url, '/'), '^.*/', '');

  if p_owner_consent is distinct from true
    or clean_url !~* '^https://(www\.)?divar\.ir/v/.+'
    or char_length(clean_url) > 1000
    or external_token = ''
    or char_length(external_token) > 200
    or external_token ~ '[[:space:]]'
    or char_length(trim(coalesce(p_title,''))) not between 3 and 70
    or char_length(trim(coalesce(p_seller,''))) not between 2 and 60
    or coalesce(p_phone,'') !~ '^09[0-9]{9}$'
    or p_category not in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر')
    or jsonb_typeof(coalesce(p_details,'{}'::jsonb)) <> 'object'
    or pg_column_size(coalesce(p_details,'{}'::jsonb)) > 8192 then
    raise exception 'اطلاعات آگهی یا تأیید اجازه انتشار معتبر نیست.' using errcode='22023';
  end if;

  begin
    insert into public.ads(
      title,category,price,area,description,seller,phone,icon,status,details,
      owner_id,source,external_id,source_url,source_updated_at
    ) values (
      trim(p_title),p_category,left(coalesce(nullif(trim(p_price),''),'توافقی'),32),
      left(coalesce(nullif(trim(p_area),''),'مرودشت'),80),
      left(coalesce(p_description,''),700),trim(p_seller),p_phone,
      coalesce(nullif(p_icon,''),'📦'),'pending',
      coalesce(p_details,'{}'::jsonb) || jsonb_build_object(
        'منبع آگهی','دیوار',
        'اجازه انتشار','تأیید توسط ارسال‌کننده'
      ),
      auth.uid(),'divar',external_token,clean_url,now()
    ) returning id into new_id;
  exception when unique_violation then
    raise exception 'این لینک آگهی قبلاً در نیازمندی مرودشت ثبت شده است.' using errcode='23505';
  end;

  return new_id;
end;
$function$

CREATE OR REPLACE FUNCTION public.track_analytics_event(p_event_type text, p_ad_id uuid DEFAULT NULL::uuid, p_session_id uuid DEFAULT NULL::uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if p_session_id is null or p_event_type not in ('page_view','ad_view','contact_click','whatsapp_click','search','favorite','heartbeat') then return false; end if;
 if p_event_type in ('ad_view','contact_click','whatsapp_click','favorite') and (p_ad_id is null or not exists(select 1 from public.ads where id=p_ad_id and status='approved')) then return false; end if;
 if (select count(*) from public.analytics_events where session_id=p_session_id and created_at>now()-interval '1 minute')>=90 then return false; end if;
 insert into public.analytics_events(event_type,ad_id,session_id) values(p_event_type,p_ad_id,p_session_id); return true;
end; $function$


-- Function execute privileges: reset client-role ACLs, then restore observed grants

revoke all on function private.bump_ad_submission_rate_limit(text,integer,integer) from public, anon, authenticated, service_role;
revoke all on function private.consume_ad_submission_rate_limit() from public, anon, authenticated, service_role;
revoke all on function admin_analytics(timestamp with time zone,timestamp with time zone,text) from public, anon, authenticated, service_role;
grant execute on function admin_analytics(timestamp with time zone,timestamp with time zone,text) to "authenticated";
revoke all on function admin_resolve_ad_report(uuid,text,text) from public, anon, authenticated, service_role;
grant execute on function admin_resolve_ad_report(uuid,text,text) to "authenticated";
revoke all on function attach_ad_images(uuid,text[]) from public, anon, authenticated, service_role;
grant execute on function attach_ad_images(uuid,text[]) to "authenticated";
revoke all on function auto_approve_pending_ads(integer) from public, anon, authenticated, service_role;
grant execute on function auto_approve_pending_ads(integer) to "service_role";
revoke all on function can_upload_ad_image(text) from public, anon, authenticated, service_role;
grant execute on function can_upload_ad_image(text) to "authenticated";
revoke all on function dispatch_ad_message_webpush() from public, anon, authenticated, service_role;
revoke all on function edit_own_ad(uuid,text,text,text,text,text,text,text,jsonb) from public, anon, authenticated, service_role;
grant execute on function edit_own_ad(uuid,text,text,text,text,text,text,text,jsonb) to "authenticated";
revoke all on function enforce_divar_contact_consent() from public, anon, authenticated, service_role;
grant execute on function enforce_divar_contact_consent() to public;
revoke all on function get_webpush_config() from public, anon, authenticated, service_role;
grant execute on function get_webpush_config() to "service_role";
revoke all on function is_admin() from public, anon, authenticated, service_role;
grant execute on function is_admin() to "authenticated";
revoke all on function mark_ad_messages_read(uuid) from public, anon, authenticated, service_role;
grant execute on function mark_ad_messages_read(uuid) to "authenticated";
revoke all on function mark_own_ad_sold(uuid) from public, anon, authenticated, service_role;
grant execute on function mark_own_ad_sold(uuid) to "authenticated";
revoke all on function open_ad_conversation(uuid) from public, anon, authenticated, service_role;
grant execute on function open_ad_conversation(uuid) to "authenticated";
revoke all on function send_ad_message(uuid,text) from public, anon, authenticated, service_role;
grant execute on function send_ad_message(uuid,text) to "authenticated";
revoke all on function set_ad_published_at() from public, anon, authenticated, service_role;
grant execute on function set_ad_published_at() to public;
revoke all on function submit_ad_guarded(text,text,text,text,text,text,text,text,jsonb,text,timestamp with time zone) from public, anon, authenticated, service_role;
grant execute on function submit_ad_guarded(text,text,text,text,text,text,text,text,jsonb,text,timestamp with time zone) to "anon", "authenticated", "service_role";
revoke all on function submit_ad_report(uuid,text,text) from public, anon, authenticated, service_role;
grant execute on function submit_ad_report(uuid,text,text) to "authenticated";
revoke all on function submit_ad(text,text,text,text,text,text,text,text,jsonb) from public, anon, authenticated, service_role;
grant execute on function submit_ad(text,text,text,text,text,text,text,text,jsonb) to "anon", "authenticated";
revoke all on function submit_ad(text,text,text,text,text,text,text,text) from public, anon, authenticated, service_role;
grant execute on function submit_ad(text,text,text,text,text,text,text,text) to "anon", "authenticated";
revoke all on function submit_divar_owner_ad(text,text,text,text,text,text,text,text,jsonb,text,boolean) from public, anon, authenticated, service_role;
grant execute on function submit_divar_owner_ad(text,text,text,text,text,text,text,text,jsonb,text,boolean) to "authenticated";
revoke all on function track_analytics_event(text,uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function track_analytics_event(text,uuid,uuid) to "anon", "authenticated";

-- Storage bucket configuration (file objects are not included)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('ad-images', 'ad-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']::text[]) on conflict (id) do update set name=excluded.name, public=excluded.public, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;

-- Custom Storage RLS policies

drop policy if exists "Admins can delete ad images" on "storage"."objects";
create policy "Admins can delete ad images" on "storage"."objects" as permissive for delete to "authenticated" using (((bucket_id = 'ad-images'::text) AND is_admin()));
drop policy if exists "Pending ad owners can upload images" on "storage"."objects";
create policy "Pending ad owners can upload images" on "storage"."objects" as permissive for insert to "authenticated" with check (((bucket_id = 'ad-images'::text) AND can_upload_ad_image(name)));

-- Public application RLS policies

drop policy if exists "Conversation participants read" on "public"."ad_conversations";
create policy "Conversation participants read" on "public"."ad_conversations" as permissive for select to "authenticated" using (((( SELECT auth.uid() AS uid) = buyer_id) OR (( SELECT auth.uid() AS uid) = seller_id)));
drop policy if exists "Message participants read" on "public"."ad_messages";
create policy "Message participants read" on "public"."ad_messages" as permissive for select to "authenticated" using ((EXISTS ( SELECT 1
   FROM ad_conversations c
  WHERE ((c.id = ad_messages.conversation_id) AND ((( SELECT auth.uid() AS uid) = c.buyer_id) OR (( SELECT auth.uid() AS uid) = c.seller_id))))));
drop policy if exists "Admins read reports" on "public"."ad_reports";
create policy "Admins read reports" on "public"."ad_reports" as permissive for select to "authenticated" using (is_admin());
drop policy if exists "Admins resolve reports" on "public"."ad_reports";
create policy "Admins resolve reports" on "public"."ad_reports" as permissive for update to "authenticated" using (is_admin()) with check (is_admin());
drop policy if exists "Admins can update ads" on "public"."ads";
create policy "Admins can update ads" on "public"."ads" as permissive for update to "authenticated" using (is_admin()) with check (is_admin());
drop policy if exists "Admins or owners can delete eligible ads" on "public"."ads";
create policy "Admins or owners can delete eligible ads" on "public"."ads" as permissive for delete to "authenticated" using ((( SELECT is_admin() AS is_admin) OR ((owner_id = ( SELECT auth.uid() AS uid)) AND (status = ANY (ARRAY['pending'::text, 'rejected'::text, 'sold'::text])))));
drop policy if exists "Authenticated users can read permitted ads" on "public"."ads";
create policy "Authenticated users can read permitted ads" on "public"."ads" as permissive for select to "authenticated" using (((status = 'approved'::text) OR (owner_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));
drop policy if exists "Public can read approved ads" on "public"."ads";
create policy "Public can read approved ads" on "public"."ads" as permissive for select to "anon" using ((status = 'approved'::text));

-- Triggers

drop trigger if exists "dispatch_ad_message_webpush" on "public"."ad_messages";
CREATE TRIGGER dispatch_ad_message_webpush AFTER INSERT ON ad_messages FOR EACH ROW EXECUTE FUNCTION dispatch_ad_message_webpush();
drop trigger if exists "ads_enforce_divar_contact_consent" on "public"."ads";
CREATE TRIGGER ads_enforce_divar_contact_consent BEFORE INSERT OR UPDATE OF phone, contact_consent, contact_consent_at, contact_consent_by, contact_consent_source, source, source_sync_managed, details ON ads FOR EACH ROW EXECUTE FUNCTION enforce_divar_contact_consent();
drop trigger if exists "ads_set_published_at" on "public"."ads";
CREATE TRIGGER ads_set_published_at BEFORE INSERT OR UPDATE OF status ON ads FOR EACH ROW EXECUTE FUNCTION set_ad_published_at();

-- Table privileges for anon/authenticated/service_role

grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."ad_auto_moderation_log" to "service_role";
grant SELECT on table "public"."ad_conversations" to "authenticated";
grant REFERENCES, TRIGGER, TRUNCATE on table "public"."ad_conversations" to "service_role";
grant SELECT on table "public"."ad_messages" to "authenticated";
grant REFERENCES, TRIGGER, TRUNCATE on table "public"."ad_messages" to "service_role";
grant SELECT, UPDATE on table "public"."ad_reports" to "authenticated";
grant REFERENCES, TRIGGER, TRUNCATE on table "public"."ad_reports" to "service_role";
grant SELECT on table "public"."ads" to "anon";
grant DELETE, SELECT, UPDATE on table "public"."ads" to "authenticated";
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."ads" to "service_role";
grant REFERENCES, TRIGGER, TRUNCATE on table "public"."analytics_events" to "service_role";
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."divar_sync_category_progress" to "service_role";
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."divar_sync_runs" to "service_role";
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on table "public"."webpush_subscriptions" to "service_role";

-- Identity sequence privileges


grant usage, select on all sequences in schema public to service_role;

-- Fresh per-install salt for hashed IP rate-limit keys (never export live salt or rate-limit rows)

insert into private.ad_submission_rate_limit_config (id, pepper) values (true, md5(gen_random_uuid()::text || clock_timestamp()::text || random()::text)) on conflict (id) do nothing;


-- Schema comments

comment on column "public"."ads"."contact_consent" is 'True only when the owner explicitly authorized public display of this phone number.';
comment on column "public"."ads"."contact_consent_at" is 'Timestamp when explicit phone-display consent was recorded.';
comment on column "public"."ads"."contact_consent_by" is 'Authenticated owner or admin who recorded the phone-display consent.';
comment on column "public"."ads"."contact_consent_source" is 'Consent evidence path: owner-submitted, admin-confirmed, or Divar support authorization for an explicitly listed public contact number.';
comment on column "public"."ads"."published_at" is 'Actual time the ad most recently transitioned to approved. Existing rows were backfilled from created_at as an approximation.';
comment on column "public"."divar_sync_runs"."cleanup_skipped_reason" is 'Reason automatic stale-ad cleanup was safely skipped after an incomplete or suspicious category snapshot.';
comment on table "public"."webpush_subscriptions" is 'Private per-user browser/PWA Web Push subscriptions. Managed only by the authenticated Edge Function.';

commit;
