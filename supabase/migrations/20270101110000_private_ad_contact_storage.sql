-- Keep unconsented advertiser phone numbers out of the publicly readable ads table.
-- This migration is intentionally additive and is only staged on the experimental branch.
create table if not exists private.ad_contact_phones (
  ad_id uuid primary key references public.ads(id) on delete cascade,
  owner_id uuid references auth.users(id) on delete set null,
  phone text not null check (phone ~ '^09[0-9]{9}$'),
  updated_at timestamptz not null default now()
);
revoke all on table private.ad_contact_phones from public, anon, authenticated;

-- Preserve existing contact data privately before removing it from public rows.
insert into private.ad_contact_phones(ad_id, owner_id, phone)
select id, owner_id, phone
from public.ads
where contact_consent is not true and phone ~ '^09[0-9]{9}$'
on conflict (ad_id) do update
set owner_id=excluded.owner_id, phone=excluded.phone, updated_at=now();

update public.ads
set phone=null
where contact_consent is not true and phone is not null;

-- New submissions always store the phone in the private table first.
create or replace function public.submit_ad(
  p_title text, p_category text, p_price text, p_area text,
  p_description text, p_seller text, p_phone text, p_icon text, p_details jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare new_id uuid;
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'برای ثبت آگهی ابتدا با حساب کاربری وارد شوید.' using errcode='42501';
  end if;
  perform private.consume_ad_submission_rate_limit();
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
  ) values (
    trim(p_title),p_category,
    left(coalesce(nullif(trim(p_price),''),'توافقی'),32),
    left(coalesce(nullif(trim(p_area),''),'مرودشت'),80),
    left(coalesce(p_description,''),700),trim(p_seller),null,
    coalesce(nullif(p_icon,''),'📦'),'pending',
    coalesce(p_details,'{}'::jsonb),auth.uid()
  ) returning id into new_id;

  insert into private.ad_contact_phones(ad_id,owner_id,phone)
  values(new_id,auth.uid(),p_phone)
  on conflict(ad_id) do update set owner_id=excluded.owner_id,phone=excluded.phone,updated_at=now();

  return new_id;
end;
$function$;

-- Consent is the only operation that copies a private number into the public ads row.
create or replace function public.set_ad_contact_consent(p_ad_id uuid, p_consent boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_ad public.ads%rowtype;
  v_phone text;
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'برای ثبت رضایت ابتدا با حساب کاربری وارد شوید.' using errcode='42501';
  end if;
  select * into v_ad from public.ads
  where id=p_ad_id and owner_id=auth.uid()
  for update;
  if not found then raise exception 'آگهی متعلق به این حساب پیدا نشد.' using errcode='42501'; end if;
  if v_ad.status <> 'pending' or v_ad.source <> 'native' then
    raise exception 'رضایت فقط برای آگهی بومیِ در انتظار بررسی قابل ثبت است.' using errcode='22023';
  end if;

  if coalesce(p_consent,false) then
    select phone into v_phone from private.ad_contact_phones
    where ad_id=p_ad_id and owner_id=auth.uid();
    v_phone := coalesce(v_phone,v_ad.phone);
    if coalesce(v_phone,'') !~ '^09[0-9]{9}$' then
      raise exception 'شماره تماس معتبر برای انتشار عمومی پیدا نشد.' using errcode='22023';
    end if;
  else
    v_phone := coalesce(v_ad.phone,'');
    if v_phone ~ '^09[0-9]{9}$' then
      insert into private.ad_contact_phones(ad_id,owner_id,phone)
      values(p_ad_id,auth.uid(),v_phone)
      on conflict(ad_id) do update set owner_id=excluded.owner_id,phone=excluded.phone,updated_at=now();
    end if;
  end if;

  update public.ads
  set phone=case when coalesce(p_consent,false) then v_phone else null end,
      contact_consent=coalesce(p_consent,false),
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

-- Let only the owner retrieve their own phone for the edit form.
create or replace function public.get_own_ad_phone(p_ad_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare v_phone text;
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'ابتدا وارد حساب کاربری شوید.' using errcode='42501';
  end if;
  select case when a.contact_consent is true then a.phone else coalesce(p.phone,a.phone) end
  into v_phone
  from public.ads a
  left join private.ad_contact_phones p on p.ad_id=a.id and p.owner_id=a.owner_id
  where a.id=p_ad_id and a.owner_id=auth.uid();
  if not found then
    raise exception 'آگهی متعلق به این حساب پیدا نشد.' using errcode='42501';
  end if;
  return v_phone;
end;
$function$;
revoke all on function public.get_own_ad_phone(uuid) from public;
revoke all on function public.get_own_ad_phone(uuid) from anon;
grant execute on function public.get_own_ad_phone(uuid) to authenticated;

-- Editing keeps the number private unless the owner explicitly consents to public display.
create or replace function private.edit_own_ad_with_contact_consent(
  p_ad_id uuid, p_title text, p_category text, p_price text, p_area text,
  p_description text, p_seller text, p_phone text, p_details jsonb, p_contact_consent boolean
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_ad public.ads%rowtype;
  v_consent boolean;
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'ابتدا وارد حساب شوید.' using errcode='42501';
  end if;
  if char_length(trim(coalesce(p_title,''))) not between 3 and 70
    or char_length(trim(coalesce(p_seller,''))) not between 2 and 60
    or coalesce(p_phone,'') !~ '^09[0-9]{9}$'
    or p_category not in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر')
    or jsonb_typeof(coalesce(p_details,'{}'::jsonb)) <> 'object'
    or pg_column_size(coalesce(p_details,'{}'::jsonb)) > 8192 then
    raise exception 'اطلاعات آگهی معتبر نیست.' using errcode='22023';
  end if;

  select * into v_ad from public.ads
  where id=p_ad_id and owner_id=auth.uid() and status in ('pending','rejected','approved')
  for update;
  if not found then raise exception 'آگهی متعلق به این حساب نیست یا قابل ویرایش نیست.' using errcode='42501'; end if;

  v_consent := case
    when v_ad.source='divar' and coalesce(v_ad.source_sync_managed,false) then v_ad.contact_consent
    else coalesce(p_contact_consent,false)
  end;

  if not (v_ad.source='divar' and coalesce(v_ad.source_sync_managed,false)) then
    insert into private.ad_contact_phones(ad_id,owner_id,phone)
    values(p_ad_id,auth.uid(),p_phone)
    on conflict(ad_id) do update set owner_id=excluded.owner_id,phone=excluded.phone,updated_at=now();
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
    phone=case when v_ad.source='divar' and coalesce(v_ad.source_sync_managed,false) then v_ad.phone
               when v_consent then p_phone else null end,
    details=coalesce(p_details,'{}'::jsonb),
    contact_consent=v_consent,
    contact_consent_at=case when v_ad.source='divar' and coalesce(v_ad.source_sync_managed,false) then v_ad.contact_consent_at when v_consent then now() else null end,
    contact_consent_by=case when v_ad.source='divar' and coalesce(v_ad.source_sync_managed,false) then v_ad.contact_consent_by when v_consent then auth.uid() else null end,
    contact_consent_source=case when v_ad.source='divar' and coalesce(v_ad.source_sync_managed,false) then v_ad.contact_consent_source when v_consent then 'owner_edit' else null end,
    status='pending'
  where id=p_ad_id and owner_id=auth.uid();
  return true;
end;
$function$;

comment on table private.ad_contact_phones is
'Private owner contact numbers. Public ads.phone is populated only after explicit public-display consent.';


-- Admin-only contact lookup for the moderation panel; never expose the private table itself.
create or replace function public.get_admin_ad_contacts(p_ad_ids uuid[])
returns table(ad_id uuid, phone text)
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'دسترسی مدیر لازم است.' using errcode='42501';
  end if;
  return query
  select a.id, case when a.contact_consent is true then a.phone else coalesce(p.phone,a.phone) end
  from public.ads a
  left join private.ad_contact_phones p on p.ad_id=a.id
  where a.id=any(coalesce(p_ad_ids,'{}'::uuid[]));
end;
$function$;
revoke all on function public.get_admin_ad_contacts(uuid[]) from public;
revoke all on function public.get_admin_ad_contacts(uuid[]) from anon;
grant execute on function public.get_admin_ad_contacts(uuid[]) to authenticated;

-- Admin edits may update the stored contact, but cannot grant public-display consent.
-- If the number changes, any previous consent is invalidated.
create or replace function public.admin_edit_ad(
  p_ad_id uuid, p_title text, p_category text, p_price text, p_area text,
  p_description text, p_seller text, p_phone text, p_details jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_ad public.ads%rowtype;
  v_old_phone text;
  v_consent boolean;
begin
  if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'دسترسی مدیر لازم است.' using errcode='42501';
  end if;
  if char_length(trim(coalesce(p_title,''))) not between 3 and 70
    or char_length(trim(coalesce(p_seller,''))) not between 2 and 60
    or coalesce(p_phone,'') !~ '^09[0-9]{9}$'
    or p_category not in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر')
    or jsonb_typeof(coalesce(p_details,'{}'::jsonb)) <> 'object'
    or pg_column_size(coalesce(p_details,'{}'::jsonb)) > 8192 then
    raise exception 'اطلاعات آگهی معتبر نیست.' using errcode='22023';
  end if;

  select * into v_ad from public.ads where id=p_ad_id for update;
  if not found then raise exception 'آگهی پیدا نشد.' using errcode='P0002'; end if;
  select p.phone into v_old_phone from private.ad_contact_phones p where p.ad_id=p_ad_id;
  v_old_phone := case when v_ad.contact_consent is true then v_ad.phone else coalesce(v_old_phone,v_ad.phone) end;
  v_consent := coalesce(v_ad.contact_consent,false) and v_old_phone=p_phone;

  insert into private.ad_contact_phones(ad_id,owner_id,phone)
  values(p_ad_id,v_ad.owner_id,p_phone)
  on conflict(ad_id) do update set owner_id=excluded.owner_id,phone=excluded.phone,updated_at=now();

  update public.ads set
    title=trim(p_title),category=p_category,
    icon=case p_category when 'املاک' then '🏠' when 'خودرو و موتور' then '🚗'
      when 'استخدام' then '💼' when 'خانه و زندگی' then '🛋️'
      when 'موبایل و دیجیتال' then '📱' when 'خدمات' then '🧰'
      when 'کشاورزی' then '🌱' when 'خرید و فروش' then '🛍️' else '📦' end,
    price=left(coalesce(nullif(trim(p_price),''),'توافقی'),32),
    area=left(coalesce(nullif(trim(p_area),''),'مرودشت'),80),
    description=left(coalesce(p_description,''),700),
    seller=trim(p_seller),details=coalesce(p_details,'{}'::jsonb),
    phone=case when v_consent then p_phone else null end,
    contact_consent=v_consent,
    contact_consent_at=case when v_consent then v_ad.contact_consent_at else null end,
    contact_consent_by=case when v_consent then v_ad.contact_consent_by else null end,
    contact_consent_source=case when v_consent then v_ad.contact_consent_source else null end
  where id=p_ad_id;

  return jsonb_build_object('ok',true,'contact_consent',v_consent);
end;
$function$;
revoke all on function public.admin_edit_ad(uuid,text,text,text,text,text,text,text,jsonb) from public;
revoke all on function public.admin_edit_ad(uuid,text,text,text,text,text,text,text,jsonb) from anon;
grant execute on function public.admin_edit_ad(uuid,text,text,text,text,text,text,text,jsonb) to authenticated;


-- Owner-submitted Divar ads already require explicit owner consent; persist that consent
-- in the canonical fields and keep a private copy for later consent revocation/editing.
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
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'برای ثبت آگهی با اجازه صاحب آگهی ابتدا وارد حساب شوید.' using errcode='42501';
  end if;

  perform private.consume_ad_submission_rate_limit();
  clean_url := split_part(split_part(trim(coalesce(p_divar_url,'')), '#', 1), '?', 1);
  external_token := regexp_replace(rtrim(clean_url, '/'), '^.*/', '');

  if p_owner_consent is distinct from true
    or clean_url !~* '^https://(www\\.)?divar\\.ir/v/.+'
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
      owner_id,source,external_id,source_url,source_updated_at,
      contact_consent,contact_consent_at,contact_consent_by,contact_consent_source
    ) values (
      trim(p_title),p_category,left(coalesce(nullif(trim(p_price),''),'توافقی'),32),
      left(coalesce(nullif(trim(p_area),''),'مرودشت'),80),
      left(coalesce(p_description,''),700),trim(p_seller),p_phone,
      coalesce(nullif(p_icon,''),'📦'),'pending',
      coalesce(p_details,'{}'::jsonb) || jsonb_build_object(
        'منبع آگهی','دیوار',
        'اجازه انتشار','تأیید توسط ارسال‌کننده'
      ),
      auth.uid(),'divar',external_token,clean_url,now(),
      true,now(),auth.uid(),'owner_submitted_divar'
    ) returning id into new_id;
  exception when unique_violation then
    raise exception 'این لینک آگهی قبلاً در نیازمندی مرودشت ثبت شده است.' using errcode='23505';
  end;

  insert into private.ad_contact_phones(ad_id,owner_id,phone)
  values(new_id,auth.uid(),p_phone)
  on conflict(ad_id) do update set owner_id=excluded.owner_id,phone=excluded.phone,updated_at=now();

  return new_id;
end;
$function$;
revoke all on function public.submit_divar_owner_ad(text,text,text,text,text,text,text,text,jsonb,text,boolean) from public;
revoke all on function public.submit_divar_owner_ad(text,text,text,text,text,text,text,text,jsonb,text,boolean) from anon;
grant execute on function public.submit_divar_owner_ad(text,text,text,text,text,text,text,text,jsonb,text,boolean) to authenticated;
