begin;

create or replace function public.submit_divar_owner_ad(
  p_title text,
  p_category text,
  p_price text,
  p_area text,
  p_description text,
  p_seller text,
  p_phone text,
  p_icon text,
  p_details jsonb,
  p_divar_url text,
  p_owner_consent boolean
)
returns uuid
language plpgsql
security definer
set search_path=''
as $function$
declare
  new_id uuid;
  clean_url text;
  external_token text;
begin
  if auth.uid() is null then
    raise exception 'برای ثبت آگهی با اجازه صاحب آگهی ابتدا وارد حساب شوید.' using errcode='42501';
  end if;

  -- Reuse the atomic user/IP submission limits used by native ad submissions.
  perform private.consume_ad_submission_rate_limit();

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

revoke all on function public.submit_divar_owner_ad(text,text,text,text,text,text,text,text,jsonb,text,boolean) from public,anon;
grant execute on function public.submit_divar_owner_ad(text,text,text,text,text,text,text,text,jsonb,text,boolean) to authenticated;

commit;