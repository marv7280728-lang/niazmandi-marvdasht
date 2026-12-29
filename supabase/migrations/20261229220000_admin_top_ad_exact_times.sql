create or replace function public.admin_analytics_top_ad_times(
  p_from timestamptz,
  p_to timestamptz,
  p_ad_ids uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'دسترسی مدیر لازم است.' using errcode = '42501';
  end if;

  if p_from is null or p_to is null or p_to <= p_from
    or p_to - p_from > interval '93 days' then
    raise exception 'بازه زمانی معتبر نیست (حداکثر ۹۳ روز).' using errcode = '22023';
  end if;

  if coalesce(cardinality(p_ad_ids), 0) > 8 then
    raise exception 'حداکثر زمان ۸ آگهی قابل دریافت است.' using errcode = '22023';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'ad_id', x.ad_id,
    'last_impression_at', x.last_impression_at,
    'last_view_at', x.last_view_at
  )), '[]'::jsonb)
  into v_result
  from (
    select e.ad_id,
      max(e.created_at) filter (where e.event_type = 'ad_impression') as last_impression_at,
      max(e.created_at) filter (where e.event_type = 'ad_view') as last_view_at
    from public.analytics_events e
    where e.ad_id = any(coalesce(p_ad_ids, '{}'::uuid[]))
      and e.created_at >= p_from
      and e.created_at < p_to
      and e.event_type in ('ad_impression', 'ad_view')
      and coalesce(e.metadata->>'automated_test', 'false') <> 'true'
    group by e.ad_id
  ) x;

  return v_result;
end;
$function$;

revoke all on function public.admin_analytics_top_ad_times(timestamptz,timestamptz,uuid[]) from public;
revoke all on function public.admin_analytics_top_ad_times(timestamptz,timestamptz,uuid[]) from anon;
grant execute on function public.admin_analytics_top_ad_times(timestamptz,timestamptz,uuid[]) to authenticated;
