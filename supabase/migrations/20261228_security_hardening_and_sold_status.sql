-- Security hardening for ad ingestion and the sold-status repair.
-- Client submissions continue through the validated SECURITY DEFINER RPCs.
-- Only the trusted Divar Marvdasht sync service may create sync-managed rows.
begin;

-- Prevent clients from forging source_sync_managed/source/external_id fields
-- through the public table endpoint. The app already submits through RPCs.
revoke all on table public.ads from anon, authenticated;
grant select on table public.ads to anon, authenticated;
-- Admin dashboard PATCH actions are protected by the existing is_admin() RLS policy.
-- Authenticated owners retain DELETE for their own pending/rejected/sold ads.
grant update, delete on table public.ads to authenticated;
drop policy if exists "Public can submit pending ads" on public.ads;
drop policy if exists "Admins can insert external ads" on public.ads;

-- The newer constraint already includes sold; remove the stale legacy check
-- that still rejects it.
alter table public.ads drop constraint if exists ads_status_check;

-- SECURITY DEFINER functions must not inherit a caller-controlled search_path.
create or replace function public.submit_ad(
  p_title text, p_category text, p_price text, p_area text,
  p_description text, p_seller text, p_phone text, p_icon text
)
returns uuid
language sql
security definer
set search_path = ''
as $function$
  select public.submit_ad(
    p_title,p_category,p_price,p_area,p_description,p_seller,p_phone,p_icon,'{}'::jsonb
  );
$function$;

create or replace function public.submit_ad(
  p_title text, p_category text, p_price text, p_area text,
  p_description text, p_seller text, p_phone text, p_icon text, p_details jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  new_id uuid;
begin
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

create or replace function public.submit_divar_owner_ad(
  p_title text, p_category text, p_price text, p_area text,
  p_description text, p_seller text, p_phone text, p_icon text,
  p_details jsonb, p_divar_url text, p_owner_consent boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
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
$function$;

create or replace function public.mark_own_ad_sold(p_ad_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  update public.ads
  set status='sold'
  where id=p_ad_id and owner_id=auth.uid() and status='approved';

  if not found then
    raise exception 'آگهی منتشرشده متعلق به این حساب پیدا نشد.' using errcode='42501';
  end if;
  return true;
end;
$function$;

-- Automatic approval is restricted to rows written by the trusted,
-- server-side Divar Marvdasht sync. Native and user-submitted Divar URLs
-- remain in manual review; a client checkbox is not source verification.
create or replace function public.auto_approve_pending_ads(p_limit integer default 50)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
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
$function$;

-- Remove implicit PUBLIC execution and grant each RPC only to its callers.
revoke all on function public.submit_ad(text,text,text,text,text,text,text,text) from public;
revoke all on function public.submit_ad(text,text,text,text,text,text,text,text,jsonb) from public;
revoke all on function public.submit_divar_owner_ad(text,text,text,text,text,text,text,text,jsonb,text,boolean) from public;
revoke all on function public.mark_own_ad_sold(uuid) from public;
revoke all on function public.auto_approve_pending_ads(integer) from public, anon, authenticated;

grant execute on function public.submit_ad(text,text,text,text,text,text,text,text) to anon, authenticated;
grant execute on function public.submit_ad(text,text,text,text,text,text,text,text,jsonb) to anon, authenticated;
grant execute on function public.submit_divar_owner_ad(text,text,text,text,text,text,text,text,jsonb,text,boolean) to anon, authenticated;
grant execute on function public.mark_own_ad_sold(uuid) to authenticated;
grant execute on function public.auto_approve_pending_ads(integer) to service_role;

commit;
