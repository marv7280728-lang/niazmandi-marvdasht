-- Align campaign analytics events with the live event schema and preserve ad impressions.
alter table public.analytics_events
  drop constraint if exists analytics_events_event_type_check;

alter table public.analytics_events
  add constraint analytics_events_event_type_check
  check (event_type = any (array[
    'page_view','ad_impression','ad_view','contact_click','whatsapp_click','search','favorite','heartbeat',
    'nav_click','category_click','share_click','post_form_open','account_open',
    'filter_change','sort_change','compare_add','report_open','chat_open','account_action',
    'ui_click','native_post_cta_click','site_share_click'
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
  if p_session_id is null
    or p_event_type not in (
      'page_view','ad_impression','ad_view','contact_click','whatsapp_click','search','favorite','heartbeat',
      'nav_click','category_click','share_click','post_form_open','account_open',
      'filter_change','sort_change','compare_add','report_open','chat_open','account_action',
      'ui_click','native_post_cta_click','site_share_click'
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

  v_referrer := lower(left(regexp_replace(coalesce(p_referrer_host, ''), '^www\\.', ''), 120));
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
