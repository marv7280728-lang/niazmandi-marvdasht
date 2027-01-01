-- Auto-publish only complete, low-risk native submissions after their images finish uploading.
-- Incomplete, duplicate, suspicious, and Divar-sourced ads remain in the existing admin queue.
create or replace function public.finalize_ad_submission(p_ad_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_ad public.ads%rowtype;
  v_reason text;
  v_normalized_title text;
begin
  if auth.uid() is null
     or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'برای تکمیل ثبت آگهی ابتدا با حساب ثبت‌شده وارد شوید.'
      using errcode = '42501';
  end if;
  select * into v_ad from public.ads
  where id = p_ad_id and owner_id = auth.uid()
  for update;
  if not found then
    raise exception 'آگهی متعلق به این حساب پیدا نشد.' using errcode = '42501';
  end if;
  if v_ad.status = 'approved' then
    return jsonb_build_object('status','approved','already_published',true);
  end if;
  if v_ad.status <> 'pending' or v_ad.source <> 'native' then
    return jsonb_build_object('status',v_ad.status,'reason_fa','این آگهی از مسیر انتشار خودکار پشتیبانی نمی‌کند.');
  end if;
  if v_ad.contact_consent is distinct from true
     or v_ad.contact_consent_by is distinct from auth.uid()
     or v_ad.contact_consent_at is null then
    return jsonb_build_object('status','pending','reason_fa','رضایت صریح برای نمایش عمومی شماره تماس ثبت نشده است؛ آگهی در صف بررسی مدیر می‌ماند.','manual_review',true);
  end if;
  v_normalized_title := lower(regexp_replace(trim(coalesce(v_ad.title,'')), '[[:space:][:punct:]]', '', 'g'));
  if char_length(trim(coalesce(v_ad.title,''))) not between 3 and 70
     or char_length(trim(coalesce(v_ad.seller,''))) not between 2 and 60
     or coalesce(v_ad.phone,'') !~ '^09[0-9]{9}$'
     or v_ad.category not in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر')
     or char_length(trim(coalesce(v_ad.area,''))) not between 2 and 80
     or char_length(trim(coalesce(v_ad.price,''))) < 1
     or jsonb_typeof(coalesce(v_ad.details,'{}'::jsonb)) <> 'object' then
    v_reason := 'اطلاعات اصلی آگهی کامل یا معتبر نیست.';
  elsif char_length(trim(coalesce(v_ad.description,''))) < 20 then
    v_reason := 'توضیحات آگهی کوتاه است؛ حداقل ۲۰ نویسه توضیح لازم است.';
  elsif coalesce(jsonb_object_length(v_ad.details),0) < 1 then
    v_reason := 'مشخصات تکمیلی دسته‌بندی تکمیل نشده است.';
  elsif coalesce(cardinality(v_ad.image_paths),0) < 1 then
    v_reason := 'برای انتشار خودکار حداقل یک تصویر لازم است.';
  elsif exists (
    select 1 from unnest(coalesce(v_ad.image_paths,'{}'::text[])) as image_path
    where not exists (select 1 from storage.objects o where o.bucket_id='ad-images' and o.name=image_path)
  ) then
    v_reason := 'بارگذاری همه تصاویر هنوز کامل یا قابل تأیید نیست.';
  elsif coalesce(v_ad.description,'') ~* '(https?://|www[.])' then
    v_reason := 'توضیحات دارای پیوند خارجی است و باید بررسی شود.';
  elsif exists (select 1 from public.ad_reports r where r.ad_id=v_ad.id) then
    v_reason := 'برای این آگهی گزارش ثبت شده است.';
  elsif exists (
    select 1 from public.ads other
    where other.id<>v_ad.id and other.status in ('pending','approved')
      and other.created_at>=now()-interval '30 days'
      and other.phone=v_ad.phone
      and lower(regexp_replace(trim(coalesce(other.title,'')), '[[:space:][:punct:]]', '', 'g'))=v_normalized_title
  ) then
    v_reason := 'آگهی مشابه با همین شماره تماس در ۳۰ روز اخیر وجود دارد.';
  end if;
  if v_reason is not null then
    return jsonb_build_object('status','pending','reason_fa',v_reason,'manual_review',true);
  end if;
  update public.ads set status='approved'
  where id=v_ad.id and owner_id=auth.uid() and status='pending';
  if not found then
    raise exception 'وضعیت آگهی در زمان انتشار تغییر کرده است؛ دوباره تلاش کنید.' using errcode='40001';
  end if;
  insert into public.ad_auto_moderation_log(ad_id,action,reason)
  values(v_ad.id,'approved','تأیید خودکار آگهی بومی پس از تکمیل اطلاعات، مشخصات دسته‌بندی و بارگذاری تصویر؛ بدون تشخیص مورد تکراری یا پیوند خارجی.');
  return jsonb_build_object('status','approved','already_published',false,'reason_fa','آگهی کامل و بدون نشانه‌های اولیه اسپم بود.');
end;
$function$;
-- Record the advertiser's explicit choice about public phone-number display.
create or replace function public.set_ad_contact_consent(p_ad_id uuid, p_consent boolean)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare v_ad public.ads%rowtype;
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'برای ثبت رضایت ابتدا با حساب کاربری وارد شوید.' using errcode = '42501';
  end if;
  select * into v_ad from public.ads where id=p_ad_id and owner_id=auth.uid() for update;
  if not found then raise exception 'آگهی متعلق به این حساب پیدا نشد.' using errcode = '42501'; end if;
  if v_ad.status <> 'pending' or v_ad.source <> 'native' then
    raise exception 'رضایت فقط برای آگهی بومیِ در انتظار بررسی قابل ثبت است.' using errcode = '22023';
  end if;
  update public.ads
  set contact_consent=coalesce(p_consent,false),
      contact_consent_at=case when coalesce(p_consent,false) then now() else null end,
      contact_consent_by=case when coalesce(p_consent,false) then auth.uid() else null end,
      contact_consent_source=case when coalesce(p_consent,false) then 'native_submission' else null end
  where id=p_ad_id and owner_id=auth.uid() and status='pending';
  return jsonb_build_object('ok',true,'contact_consent',coalesce(p_consent,false));
end;
$function$;
revoke all on function public.set_ad_contact_consent(uuid, boolean) from public;
revoke all on function public.set_ad_contact_consent(uuid, boolean) from anon;
grant execute on function public.set_ad_contact_consent(uuid, boolean) to authenticated;
comment on function public.set_ad_contact_consent(uuid, boolean) is
'Records an explicit, owner-authenticated choice for public phone-number display on a pending native ad.';

revoke all on function public.finalize_ad_submission(uuid) from public;
revoke all on function public.finalize_ad_submission(uuid) from anon;
grant execute on function public.finalize_ad_submission(uuid) to authenticated;
comment on function public.finalize_ad_submission(uuid) is
'Publishes only owner-submitted native ads after upload completion and deterministic completeness/duplicate checks. Other submissions remain pending for admin review.';
