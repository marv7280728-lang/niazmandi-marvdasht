-- Privacy-conscious first-party analytics for the Marvdasht classifieds app.
create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  event_type text not null check (event_type in ('page_view','ad_view','contact_click','whatsapp_click','search','favorite')),
  ad_id uuid references public.ads(id) on delete set null,
  session_id uuid not null,
  created_at timestamptz not null default now()
);
create index if not exists analytics_events_created_idx on public.analytics_events(created_at desc);
create index if not exists analytics_events_type_created_idx on public.analytics_events(event_type,created_at desc);
create index if not exists analytics_events_ad_idx on public.analytics_events(ad_id,created_at desc) where ad_id is not null;
alter table public.analytics_events enable row level security;
revoke all on public.analytics_events from public, anon, authenticated;

create or replace function public.track_analytics_event(
  p_event_type text, p_ad_id uuid default null, p_session_id uuid default null
) returns boolean
language plpgsql security definer set search_path=public,pg_temp
as $$
begin
  if p_session_id is null or p_event_type not in ('page_view','ad_view','contact_click','whatsapp_click','search','favorite') then
    return false;
  end if;
  if p_event_type in ('ad_view','contact_click','whatsapp_click','favorite') then
    if p_ad_id is null or not exists(select 1 from public.ads where id=p_ad_id and status='approved') then
      return false;
    end if;
  end if;
  if (select count(*) from public.analytics_events
      where session_id=p_session_id and created_at>now()-interval '1 minute') >= 90 then
    return false;
  end if;
  insert into public.analytics_events(event_type,ad_id,session_id)
  values(p_event_type,p_ad_id,p_session_id);
  return true;
end;
$$;
revoke all on function public.track_analytics_event(text,uuid,uuid) from public;
grant execute on function public.track_analytics_event(text,uuid,uuid) to anon,authenticated;

create or replace function public.admin_analytics(
  p_from timestamptz default now()-interval '7 days',
  p_to timestamptz default now(),
  p_bucket text default 'day'
) returns jsonb
language plpgsql security definer set search_path=public,pg_temp
as $$
declare
  v_from timestamptz := coalesce(p_from,now()-interval '7 days');
  v_to timestamptz := coalesce(p_to,now());
  v_bucket text := case when p_bucket='hour' then 'hour' else 'day' end;
  result jsonb;
begin
  if not public.is_admin() then raise exception 'دسترسی مدیر لازم است.' using errcode='42501'; end if;
  if v_to<=v_from or v_to-v_from>interval '93 days' then
    raise exception 'بازه زمانی معتبر نیست (حداکثر ۹۳ روز).' using errcode='22023';
  end if;
  select jsonb_build_object(
    'totals', jsonb_build_object(
      'page_views',(select count(*) from public.analytics_events where event_type='page_view' and created_at>=v_from and created_at<v_to),
      'ad_views',(select count(*) from public.analytics_events where event_type='ad_view' and created_at>=v_from and created_at<v_to),
      'contact_clicks',(select count(*) from public.analytics_events where event_type='contact_click' and created_at>=v_from and created_at<v_to),
      'whatsapp_clicks',(select count(*) from public.analytics_events where event_type='whatsapp_click' and created_at>=v_from and created_at<v_to),
      'searches',(select count(*) from public.analytics_events where event_type='search' and created_at>=v_from and created_at<v_to),
      'favorites',(select count(*) from public.analytics_events where event_type='favorite' and created_at>=v_from and created_at<v_to),
      'unique_visitors',(select count(distinct session_id) from public.analytics_events where created_at>=v_from and created_at<v_to),
      'active_now',(select count(distinct session_id) from public.analytics_events where created_at>=now()-interval '5 minutes')
    ),
    'series', coalesce((
      select jsonb_agg(jsonb_build_object(
        'bucket',g.t,
        'page_views',coalesce(x.page_views,0),
        'ad_views',coalesce(x.ad_views,0),
        'contact_clicks',coalesce(x.contact_clicks,0)
      ) order by g.t)
      from generate_series(
        date_trunc(v_bucket,v_from),
        date_trunc(v_bucket,v_to),
        case when v_bucket='hour' then interval '1 hour' else interval '1 day' end
      ) g(t)
      left join (
        select date_trunc(v_bucket,created_at) bucket,
          count(*) filter(where event_type='page_view') page_views,
          count(*) filter(where event_type='ad_view') ad_views,
          count(*) filter(where event_type='contact_click') contact_clicks
        from public.analytics_events where created_at>=v_from and created_at<v_to
        group by 1
      ) x on x.bucket=g.t
    ),'[]'::jsonb),
    'top_ads',coalesce((
      select jsonb_agg(z) from (
        select a.id,a.title,a.category,
          count(*) filter(where e.event_type='ad_view') as views,
          count(*) filter(where e.event_type='contact_click') as contacts,
          count(*) filter(where e.event_type='whatsapp_click') as whatsapp
        from public.analytics_events e join public.ads a on a.id=e.ad_id
        where e.created_at>=v_from and e.created_at<v_to and e.event_type in ('ad_view','contact_click','whatsapp_click')
        group by a.id,a.title,a.category order by views desc,contacts desc limit 8
      ) z
    ),'[]'::jsonb),
    'categories',coalesce((
      select jsonb_agg(z) from (
        select a.category,count(*) as views from public.analytics_events e
        join public.ads a on a.id=e.ad_id
        where e.event_type='ad_view' and e.created_at>=v_from and e.created_at<v_to
        group by a.category order by views desc limit 9
      ) z
    ),'[]'::jsonb)
  ) into result;
  return result;
end;
$$;
revoke all on function public.admin_analytics(timestamptz,timestamptz,text) from public,anon;
grant execute on function public.admin_analytics(timestamptz,timestamptz,text) to authenticated;
