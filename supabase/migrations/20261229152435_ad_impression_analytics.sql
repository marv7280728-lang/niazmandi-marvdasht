-- Track an ad-card impression separately from opening its detail view.
alter table public.analytics_events
  drop constraint if exists analytics_events_event_type_check;

alter table public.analytics_events
  add constraint analytics_events_event_type_check
  check (event_type = any (array[
    'page_view','ad_impression','ad_view','contact_click','whatsapp_click','search','favorite','heartbeat',
    'nav_click','category_click','share_click','post_form_open','account_open',
    'filter_change','sort_change','compare_add','report_open','chat_open','account_action','ui_click'
  ]::text[]));

create or replace function public.track_analytics_event_v2(
  p_event_type text,
  p_ad_id uuid default null,
  p_session_id uuid default null,
  p_visitor_id uuid default null,
  p_page_path text default null,
  p_page_title text default null,
  p_referrer_host text default null,
  p_device_type text default null,
  p_browser text default null,
  p_os text default null,
  p_viewport_width integer default null,
  p_viewport_height integer default null,
  p_action_label text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_path text;
  v_referrer text;
  v_device text;
  v_browser text;
  v_os text;
  v_label text;
  v_metadata jsonb;
begin
  if p_session_id is null or p_event_type is null
    or p_event_type not in (
      'page_view','ad_impression','ad_view','contact_click','whatsapp_click','search','favorite','heartbeat',
      'nav_click','category_click','share_click','post_form_open','account_open',
      'filter_change','sort_change','compare_add','report_open','chat_open','account_action','ui_click'
    ) then
    return false;
  end if;

  if p_event_type in ('ad_impression','ad_view','contact_click','whatsapp_click','favorite','share_click')
    and (p_ad_id is null or not exists (
      select 1 from public.ads where id = p_ad_id and status = 'approved'
    )) then
    return false;
  end if;

  if (select count(*) from public.analytics_events
      where session_id = p_session_id and created_at > now() - interval '1 minute') >= 90 then
    return false;
  end if;

  v_path := left(regexp_replace(coalesce(p_page_path, ''), '[?#].*$', ''), 240);
  if v_path = '' or v_path !~ '^/' then v_path := '/'; end if;

  v_referrer := lower(left(regexp_replace(coalesce(p_referrer_host, ''), '^www\.', ''), 120));
  if v_referrer !~ '^[a-z0-9.-]+$' then v_referrer := null; end if;

  v_device := case when p_device_type in ('mobile','tablet','desktop') then p_device_type else 'unknown' end;
  v_browser := nullif(left(regexp_replace(coalesce(p_browser, ''), '[[:cntrl:]]', '', 'g'), 40), '');
  v_os := nullif(left(regexp_replace(coalesce(p_os, ''), '[[:cntrl:]]', '', 'g'), 40), '');
  v_label := nullif(left(regexp_replace(coalesce(p_action_label, ''), '[[:cntrl:]]', '', 'g'), 80), '');
  v_metadata := case
    when jsonb_typeof(coalesce(p_metadata, '{}'::jsonb)) = 'object'
      and pg_column_size(coalesce(p_metadata, '{}'::jsonb)) <= 1024
    then coalesce(p_metadata, '{}'::jsonb)
    else '{}'::jsonb
  end;

  insert into public.analytics_events (
    event_type, ad_id, session_id, visitor_id, page_path, page_title,
    referrer_host, device_type, browser, os, viewport_width, viewport_height,
    action_label, metadata
  ) values (
    p_event_type, p_ad_id, p_session_id, coalesce(p_visitor_id, p_session_id),
    v_path, nullif(left(regexp_replace(coalesce(p_page_title, ''), '[[:cntrl:]]', '', 'g'), 120), ''),
    v_referrer, v_device, v_browser, v_os,
    case when p_viewport_width between 1 and 10000 then p_viewport_width else null end,
    case when p_viewport_height between 1 and 10000 then p_viewport_height else null end,
    v_label, v_metadata
  );
  return true;
end;
$function$;

revoke all on function public.track_analytics_event_v2(text,uuid,uuid,uuid,text,text,text,text,text,text,integer,integer,text,jsonb) from public;
grant execute on function public.track_analytics_event_v2(text,uuid,uuid,uuid,text,text,text,text,text,text,integer,integer,text,jsonb) to anon, authenticated;

create or replace function public.admin_analytics(
  p_from timestamptz default now() - interval '7 days',
  p_to timestamptz default now(),
  p_bucket text default 'day'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_from timestamptz := coalesce(p_from, now() - interval '7 days');
  v_to timestamptz := coalesce(p_to, now());
  v_bucket text := case when p_bucket = 'hour' then 'hour' else 'day' end;
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'دسترسی مدیر لازم است.' using errcode = '42501';
  end if;
  if v_to <= v_from or v_to - v_from > interval '93 days' then
    raise exception 'بازه زمانی معتبر نیست (حداکثر ۹۳ روز).' using errcode = '22023';
  end if;

  select jsonb_build_object(
    'totals', jsonb_build_object(
      'page_views', (select count(*) from public.analytics_events where event_type='page_view' and created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true'),
      'ad_impressions', (select count(*) from public.analytics_events where event_type='ad_impression' and created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true'),
      'ad_views', (select count(*) from public.analytics_events where event_type='ad_view' and created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true'),
      'contact_clicks', (select count(*) from public.analytics_events where event_type='contact_click' and created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true'),
      'whatsapp_clicks', (select count(*) from public.analytics_events where event_type='whatsapp_click' and created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true'),
      'searches', (select count(*) from public.analytics_events where event_type='search' and created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true'),
      'favorites', (select count(*) from public.analytics_events where event_type='favorite' and created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true'),
      'unique_visitors', (select count(distinct coalesce(visitor_id,session_id)) from public.analytics_events where created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true'),
      'active_now', (select count(distinct coalesce(visitor_id,session_id)) from public.analytics_events where event_type='heartbeat' and created_at>=now()-interval '2 minutes' and coalesce(metadata->>'automated_test','false')<>'true'),
      'registered_users', (select count(*) from auth.users where created_at>=v_from and created_at<v_to)
    ),
    'series', coalesce((
      select jsonb_agg(jsonb_build_object(
        'bucket',g.t,'page_views',coalesce(x.page_views,0),'ad_impressions',coalesce(x.ad_impressions,0),
        'ad_views',coalesce(x.ad_views,0),'contact_clicks',coalesce(x.contact_clicks,0)
      ) order by g.t)
      from generate_series(date_trunc(v_bucket,v_from),date_trunc(v_bucket,v_to),
        case when v_bucket='hour' then interval '1 hour' else interval '1 day' end) g(t)
      left join (
        select date_trunc(v_bucket,created_at) bucket,
          count(*) filter(where event_type='page_view') page_views,
          count(*) filter(where event_type='ad_impression') ad_impressions,
          count(*) filter(where event_type='ad_view') ad_views,
          count(*) filter(where event_type='contact_click') contact_clicks
        from public.analytics_events
        where created_at>=v_from and created_at<v_to
          and coalesce(metadata->>'automated_test','false')<>'true'
        group by 1
      ) x on x.bucket=g.t
    ),'[]'::jsonb),
    'top_ads', coalesce((
      select jsonb_agg(z) from (
        select a.id,a.title,a.category,
          count(*) filter(where e.event_type='ad_impression') as impressions,
          count(*) filter(where e.event_type='ad_view') as views,
          count(*) filter(where e.event_type='contact_click') as contacts,
          count(*) filter(where e.event_type='whatsapp_click') as whatsapp
        from public.analytics_events e join public.ads a on a.id=e.ad_id
        where e.created_at>=v_from and e.created_at<v_to
          and e.event_type in ('ad_impression','ad_view','contact_click','whatsapp_click')
          and coalesce(e.metadata->>'automated_test','false')<>'true'
        group by a.id,a.title,a.category
        order by impressions desc,views desc,contacts desc limit 8
      ) z
    ),'[]'::jsonb),
    'categories', coalesce((
      select jsonb_agg(z) from (
        select a.category,count(*) as views
        from public.analytics_events e join public.ads a on a.id=e.ad_id
        where e.event_type='ad_impression' and e.created_at>=v_from and e.created_at<v_to
          and coalesce(e.metadata->>'automated_test','false')<>'true'
        group by a.category order by views desc limit 9
      ) z
    ),'[]'::jsonb)
  ) into result;
  return result;
end;
$function$;

create or replace function public.admin_analytics_detail(
  p_from timestamptz default now() - interval '7 days',
  p_to timestamptz default now(),
  p_limit integer default 50
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_from timestamptz := coalesce(p_from, now() - interval '7 days');
  v_to timestamptz := coalesce(p_to, now());
  v_limit integer := greatest(10, least(coalesce(p_limit, 50), 100));
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'دسترسی مدیر لازم است.' using errcode = '42501';
  end if;
  if v_to <= v_from or v_to - v_from > interval '93 days' then
    raise exception 'بازه زمانی معتبر نیست (حداکثر ۹۳ روز).' using errcode = '22023';
  end if;

  select jsonb_build_object(
    'totals', jsonb_build_object(
      'visitors', (select count(distinct coalesce(visitor_id, session_id)) from public.analytics_events where created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true'),
      'sessions', (select count(distinct session_id) from public.analytics_events where created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true'),
      'page_views', (select count(*) from public.analytics_events where event_type='page_view' and created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true'),
      'ad_impressions', (select count(*) from public.analytics_events where event_type='ad_impression' and created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true'),
      'ad_views', (select count(*) from public.analytics_events where event_type='ad_view' and created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true'),
      'actions', (select count(*) from public.analytics_events where event_type not in ('page_view','heartbeat','ad_impression') and created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true')
    ),
    'sessions', coalesce((
      select jsonb_agg(to_jsonb(s) order by s.last_seen desc)
      from (
        select e.session_id,
          coalesce(max(e.visitor_id::text),max(e.session_id::text)) as visitor_id,
          min(e.created_at) as first_seen,max(e.created_at) as last_seen,
          count(*) filter(where e.event_type='page_view') as page_views,
          count(*) filter(where e.event_type='ad_impression') as ad_impressions,
          count(*) filter(where e.event_type='ad_view') as ad_views,
          count(*) filter(where e.event_type not in ('page_view','heartbeat','ad_impression')) as actions,
          max(e.device_type) as device_type,max(e.browser) as browser,max(e.os) as os,
          (array_agg(e.referrer_host order by e.created_at asc) filter(where e.referrer_host is not null))[1] as referrer_host,
          (array_agg(e.page_path order by e.created_at asc) filter(where e.page_path is not null))[1] as landing_path
        from public.analytics_events e
        where e.created_at>=v_from and e.created_at<v_to
          and coalesce(e.metadata->>'automated_test','false')<>'true'
        group by e.session_id order by max(e.created_at) desc limit v_limit
      ) s
    ),'[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',x.id,'session_id',x.session_id,'visitor_id',x.visitor_id,
        'event_type',x.event_type,'ad_id',x.ad_id,'ad_title',x.ad_title,
        'created_at',x.created_at,'page_path',x.page_path,'page_title',x.page_title,
        'referrer_host',x.referrer_host,'device_type',x.device_type,'browser',x.browser,
        'os',x.os,'viewport_width',x.viewport_width,'viewport_height',x.viewport_height,
        'action_label',x.action_label,'metadata',x.metadata
      ) order by x.created_at desc)
      from (
        select e.*,a.title as ad_title from public.analytics_events e
        left join public.ads a on a.id=e.ad_id
        where e.created_at>=v_from and e.created_at<v_to
          and coalesce(e.metadata->>'automated_test','false')<>'true'
        order by e.created_at desc limit 600
      ) x
    ),'[]'::jsonb),
    'pages', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.views desc)
      from (
        select page_path,count(*) as views,
          count(distinct coalesce(visitor_id,session_id)) as visitors
        from public.analytics_events
        where event_type='page_view' and created_at>=v_from and created_at<v_to
          and page_path is not null
          and coalesce(metadata->>'automated_test','false')<>'true'
        group by page_path order by count(*) desc limit 12
      ) p
    ),'[]'::jsonb),
    'actions', coalesce((
      select jsonb_agg(to_jsonb(a) order by a.events desc)
      from (
        select event_type,count(*) as events
        from public.analytics_events
        where event_type not in ('page_view','heartbeat','ad_impression')
          and created_at>=v_from and created_at<v_to
          and coalesce(metadata->>'automated_test','false')<>'true'
        group by event_type order by count(*) desc limit 16
      ) a
    ),'[]'::jsonb)
  ) into v_result;
  return v_result;
end;
$function$;
