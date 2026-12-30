begin;

create or replace function private.edit_own_ad_with_contact_consent(
  p_ad_id uuid,p_title text,p_category text,p_price text,p_area text,
  p_description text,p_seller text,p_phone text,p_details jsonb,p_contact_consent boolean
)
returns boolean
language plpgsql
security definer
set search_path=''
as $function$
begin
  if auth.uid() is null then raise exception 'ابتدا وارد حساب شوید.' using errcode='42501'; end if;
  if char_length(trim(coalesce(p_title,''))) not between 3 and 70
    or char_length(trim(coalesce(p_seller,''))) not between 2 and 60
    or coalesce(p_phone,'') !~ '^09[0-9]{9}$'
    or p_category not in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر')
    or jsonb_typeof(coalesce(p_details,'{}'::jsonb))<>'object'
    or pg_column_size(coalesce(p_details,'{}'::jsonb))>8192 then
    raise exception 'اطلاعات آگهی معتبر نیست.' using errcode='22023';
  end if;
  update public.ads set
    title=trim(p_title),category=p_category,
    icon=case p_category when 'املاک' then '🏠' when 'خودرو و موتور' then '🚗'
      when 'استخدام' then '💼' when 'خانه و زندگی' then '🛋️'
      when 'موبایل و دیجیتال' then '📱' when 'خدمات' then '🧰'
      when 'کشاورزی' then '🌱' when 'خرید و فروش' then '🛍️' else '📦' end,
    price=left(coalesce(nullif(trim(p_price),''),'توافقی'),32),
    area=left(coalesce(nullif(trim(p_area),''),'مرودشت'),80),
    description=left(coalesce(p_description,''),700),seller=trim(p_seller),
    phone=p_phone,details=coalesce(p_details,'{}'::jsonb),
    contact_consent=case when source='divar' and coalesce(source_sync_managed,false)=false
      then coalesce(p_contact_consent,false) else contact_consent end,
    status='pending'
  where id=p_ad_id and owner_id=auth.uid() and status in ('pending','rejected','approved');
  if not found then raise exception 'آگهی متعلق به این حساب نیست یا قابل ویرایش نیست.' using errcode='42501'; end if;
  return true;
end;
$function$;

grant usage on schema private to authenticated;
revoke all on function private.edit_own_ad_with_contact_consent(uuid,text,text,text,text,text,text,text,jsonb,boolean) from public,anon;
grant execute on function private.edit_own_ad_with_contact_consent(uuid,text,text,text,text,text,text,text,jsonb,boolean) to authenticated;

create or replace function public.edit_own_ad_with_contact_consent(
  p_ad_id uuid,p_title text,p_category text,p_price text,p_area text,
  p_description text,p_seller text,p_phone text,p_details jsonb,p_contact_consent boolean
)
returns boolean
language sql
security invoker
set search_path=''
as $function$
  select private.edit_own_ad_with_contact_consent(
    p_ad_id,p_title,p_category,p_price,p_area,p_description,p_seller,p_phone,p_details,p_contact_consent
  );
$function$;

create or replace function public.edit_own_ad(
  p_ad_id uuid,p_title text,p_category text,p_price text,p_area text,
  p_description text,p_seller text,p_phone text,p_details jsonb
)
returns boolean
language sql
security invoker
set search_path=''
as $function$
  select private.edit_own_ad_with_contact_consent(
    p_ad_id,p_title,p_category,p_price,p_area,p_description,p_seller,p_phone,p_details,false
  );
$function$;

revoke all on function public.edit_own_ad_with_contact_consent(uuid,text,text,text,text,text,text,text,jsonb,boolean) from public,anon;
grant execute on function public.edit_own_ad_with_contact_consent(uuid,text,text,text,text,text,text,text,jsonb,boolean) to authenticated;
revoke all on function public.edit_own_ad(uuid,text,text,text,text,text,text,text,jsonb) from public,anon;
grant execute on function public.edit_own_ad(uuid,text,text,text,text,text,text,text,jsonb) to authenticated;

commit;