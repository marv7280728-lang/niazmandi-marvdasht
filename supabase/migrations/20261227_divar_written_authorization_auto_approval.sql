-- Honor Divar support's written authorization for automatic approval/publication.
-- Scope remains the Divar Marvdasht feed imported by divar-marvdasht-sync.
begin;

create or replace function public.auto_approve_pending_ads(p_limit integer default 50)
returns jsonb
language plpgsql
security definer
set search_path=public,pg_temp
as $function$
declare
  candidate record;
  approved_count integer := 0;
  checked_count integer := 0;
  approval_reason text := 'مجوز کتبی پشتیبانی دیوار برای تأیید و انتشار خودکار؛ کنترل‌های پایه اعتبارسنجی و ضدتکرار برقرار است.';
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'این عملیات فقط برای زمان‌بند مورد اعتماد مجاز است.' using errcode='42501';
  end if;

  for candidate in
    select a.id
    from public.ads a
    where a.status='pending'
      and a.created_at >= now()-interval '14 days'
      and char_length(trim(a.title)) between 3 and 70
      and a.category in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر')
      and char_length(trim(a.area)) between 2 and 80
      and char_length(trim(a.seller)) between 2 and 60
      and char_length(trim(coalesce(a.description,''))) >= 20
      and jsonb_typeof(coalesce(a.details,'{}'::jsonb))='object'
      and not exists (select 1 from public.ad_reports r where r.ad_id=a.id)
      and (
        (a.source='native'
          and not a.source_sync_managed
          and coalesce(a.phone,'') ~ '^09[0-9]{9}$')
        or
        (a.source='divar'
          and (
            -- Imported records originate only from the fixed /s/marvdasht feed.
            -- Divar support's written authorization covers automatic approval/publication.
            a.source_sync_managed is true
            or
            -- Preserve the existing owner-submitted Divar path.
            (not a.source_sync_managed
              and a.owner_id is not null
              and a.details->>'اجازه انتشار'='تأیید توسط ارسال‌کننده'
              and coalesce(a.phone,'') ~ '^09[0-9]{9}$')
          ))
      )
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
            (a.source='divar' and a.source_sync_managed is true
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
    'policy','written_divar_support_authorization_for_marvdasht_imports',
    'manual_review_required_for_other_sources',true
  );
end;
$function$;

revoke all on function public.auto_approve_pending_ads(integer) from public,anon,authenticated;
grant execute on function public.auto_approve_pending_ads(integer) to service_role;

commit;
