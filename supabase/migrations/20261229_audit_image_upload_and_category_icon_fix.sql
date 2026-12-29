-- Audit alignment: repair real image-upload regex and keep category icon in sync on edit.
-- No ad rows or existing image objects are modified.
begin;

create or replace function public.can_upload_ad_image(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists(
    select 1
    from public.ads a
    where a.id::text = split_part(object_name, '/', 1)
      and a.status = 'pending'
      and (
        a.owner_id = auth.uid()
        or (
          auth.uid() is not null
          and coalesce((auth.jwt()->'app_metadata'->>'role') = 'admin', false)
        )
      )
      and object_name ~ ('^' || a.id::text || '/[A-Za-z0-9_-]+\.(webp|jpg|jpeg|png)$')
  );
$function$;

create or replace function public.attach_ad_images(p_ad_id uuid, p_paths text[])
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  n integer;
begin
  if auth.uid() is null then
    raise exception 'برای افزودن تصویر ابتدا وارد حساب شوید.' using errcode = '42501';
  end if;

  n := coalesce(cardinality(p_paths), 0);
  if n > 5 then
    raise exception 'حداکثر ۵ تصویر مجاز است.' using errcode = '22023';
  end if;

  if exists(
    select 1
    from unnest(coalesce(p_paths, '{}'::text[])) as p
    where p !~ ('^' || p_ad_id::text || '/[A-Za-z0-9_-]+\.(webp|jpg|jpeg|png)$')
  ) then
    raise exception 'مسیر تصویر معتبر نیست.' using errcode = '22023';
  end if;

  if exists(
    select 1
    from unnest(coalesce(p_paths, '{}'::text[])) as p
    where not exists(
      select 1
      from storage.objects o
      where o.bucket_id = 'ad-images'
        and o.name = p
    )
  ) then
    raise exception 'یکی از تصاویر بارگذاری نشده است.' using errcode = 'P0002';
  end if;

  update public.ads
  set image_paths = coalesce(p_paths, '{}'::text[])
  where id = p_ad_id
    and status = 'pending'
    and owner_id = auth.uid();

  if not found then
    raise exception 'فقط صاحب حساب آگهی در انتظار بررسی می‌تواند تصاویر را ثبت کند.' using errcode = '42501';
  end if;

  return true;
end;
$function$;

create or replace function public.edit_own_ad(
  p_ad_id uuid,
  p_title text,
  p_category text,
  p_price text,
  p_area text,
  p_description text,
  p_seller text,
  p_phone text,
  p_details jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null then
    raise exception 'ابتدا وارد حساب شوید.' using errcode = '42501';
  end if;

  if char_length(trim(coalesce(p_title, ''))) not between 3 and 70
    or char_length(trim(coalesce(p_seller, ''))) not between 2 and 60
    or coalesce(p_phone, '') !~ '^09[0-9]{9}$'
    or p_category not in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر')
    or jsonb_typeof(coalesce(p_details, '{}'::jsonb)) <> 'object'
    or pg_column_size(coalesce(p_details, '{}'::jsonb)) > 8192 then
    raise exception 'اطلاعات آگهی معتبر نیست.' using errcode = '22023';
  end if;

  update public.ads
  set
    title = trim(p_title),
    category = p_category,
    icon = case p_category
      when 'املاک' then '🏠'
      when 'خودرو و موتور' then '🚗'
      when 'استخدام' then '💼'
      when 'خانه و زندگی' then '🛋️'
      when 'موبایل و دیجیتال' then '📱'
      when 'خدمات' then '🧰'
      when 'کشاورزی' then '🌱'
      when 'خرید و فروش' then '🛍️'
      else '📦'
    end,
    price = left(coalesce(nullif(trim(p_price), ''), 'توافقی'), 32),
    area = left(coalesce(nullif(trim(p_area), ''), 'مرودشت'), 80),
    description = left(coalesce(p_description, ''), 700),
    seller = trim(p_seller),
    phone = p_phone,
    details = coalesce(p_details, '{}'::jsonb),
    status = 'pending'
  where id = p_ad_id
    and owner_id = auth.uid()
    and status in ('pending', 'rejected', 'approved');

  if not found then
    raise exception 'آگهی متعلق به این حساب نیست یا قابل ویرایش نیست.' using errcode = '42501';
  end if;

  return true;
end;
$function$;

commit;
