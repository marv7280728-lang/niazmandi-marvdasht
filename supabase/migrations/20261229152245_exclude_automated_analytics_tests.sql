-- Keep automated headless-browser smoke tests out of customer analytics.
update public.analytics_events
set metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
  'automated_test', true,
  'test_source', 'github_actions_browser_smoke'
)
where session_id in (
  '86bed2ad-2482-4a44-a073-aa8ad962f4a0',
  '817263da-df49-494a-9341-98f3e8ade1d6',
  '4206efde-1394-4c64-bde8-93ff54054cb5'
);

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
        'bucket',g.t,'page_views',coalesce(x.page_views,0),
        'ad_views',coalesce(x.ad_views,0),'contact_clicks',coalesce(x.contact_clicks,0)
      ) order by g.t)
      from generate_series(date_trunc(v_bucket,v_from),date_trunc(v_bucket,v_to),
        case when v_bucket='hour' then interval '1 hour' else interval '1 day' end) g(t)
      left join (
        select date_trunc(v_bucket,created_at) bucket,
          count(*) filter(where event_type='page_view') page_views,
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
          count(*) filter(where e.event_type='ad_view') as views,
          count(*) filter(where e.event_type='contact_click') as contacts,
          count(*) filter(where e.event_type='whatsapp_click') as whatsapp
        from public.analytics_events e join public.ads a on a.id=e.ad_id
        where e.created_at>=v_from and e.created_at<v_to
          and e.event_type in ('ad_view','contact_click','whatsapp_click')
          and coalesce(e.metadata->>'automated_test','false')<>'true'
        group by a.id,a.title,a.category
        order by views desc,contacts desc limit 8
      ) z
    ),'[]'::jsonb),
    'categories', coalesce((
      select jsonb_agg(z) from (
        select a.category,count(*) as views
        from public.analytics_events e join public.ads a on a.id=e.ad_id
        where e.event_type='ad_view' and e.created_at>=v_from and e.created_at<v_to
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
      'ad_views', (select count(*) from public.analytics_events where event_type='ad_view' and created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true'),
      'actions', (select count(*) from public.analytics_events where event_type not in ('page_view','heartbeat') and created_at>=v_from and created_at<v_to and coalesce(metadata->>'automated_test','false')<>'true')
    ),
    'sessions', coalesce((
      select jsonb_agg(to_jsonb(s) order by s.last_seen desc)
      from (
        select e.session_id,
          coalesce(max(e.visitor_id::text),max(e.session_id::text)) as visitor_id,
          min(e.created_at) as first_seen,max(e.created_at) as last_seen,
          count(*) filter(where e.event_type='page_view') as page_views,
          count(*) filter(where e.event_type='ad_view') as ad_views,
          count(*) filter(where e.event_type not in ('page_view','heartbeat')) as actions,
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
        where event_type not in ('page_view','heartbeat')
          and created_at>=v_from and created_at<v_to
          and coalesce(metadata->>'automated_test','false')<>'true'
        group by event_type order by count(*) desc limit 16
      ) a
    ),'[]'::jsonb)
  ) into v_result;
  return v_result;
end;
$function$;
