-- نیازمندی مرودشت · ارتقای فیلدهای ساختاریافته و تصاویر
-- Safe additive migration: preserves existing ads and existing columns.
alter table public.ads add column if not exists details jsonb not null default '{}'::jsonb;
alter table public.ads add column if not exists image_paths text[] not null default '{}'::text[];
alter table public.ads drop constraint if exists ads_details_object;
alter table public.ads add constraint ads_details_object check (jsonb_typeof(details)='object' and pg_column_size(details)<=8192);
alter table public.ads drop constraint if exists ads_image_paths_limit;
alter table public.ads add constraint ads_image_paths_limit check (cardinality(image_paths)<=5);

create or replace function public.submit_ad(
  p_title text,p_category text,p_price text,p_area text,p_description text,
  p_seller text,p_phone text,p_icon text,p_details jsonb
) returns uuid
language plpgsql security definer set search_path=public,pg_temp
as $$
declare new_id uuid;
begin
  if char_length(trim(coalesce(p_title,''))) not between 3 and 70 then raise exception 'عنوان آگهی باید بین ۳ تا ۷۰ نویسه باشد.' using errcode='22023'; end if;
  if p_category not in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر') then raise exception 'دسته‌بندی معتبر نیست.' using errcode='22023'; end if;
  if char_length(trim(coalesce(p_seller,''))) not between 2 and 60 then raise exception 'نام آگهی‌دهنده معتبر نیست.' using errcode='22023'; end if;
  if coalesce(p_phone,'') !~ '^09[0-9]{9}$' then raise exception 'شماره موبایل معتبر نیست.' using errcode='22023'; end if;
  if jsonb_typeof(coalesce(p_details,'{}'::jsonb)) <> 'object' or pg_column_size(coalesce(p_details,'{}'::jsonb)) > 8192 then raise exception 'جزئیات آگهی معتبر نیست.' using errcode='22023'; end if;
  insert into public.ads(title,category,price,area,description,seller,phone,icon,status,details)
  values(trim(p_title),p_category,left(coalesce(nullif(trim(p_price),''),'توافقی'),32),left(coalesce(nullif(trim(p_area),''),'مرودشت'),80),left(coalesce(p_description,''),700),trim(p_seller),p_phone,coalesce(nullif(p_icon,''),'📦'),'pending',coalesce(p_details,'{}'::jsonb))
  returning id into new_id;
  return new_id;
end $$;
revoke all on function public.submit_ad(text,text,text,text,text,text,text,text,jsonb) from public;
grant execute on function public.submit_ad(text,text,text,text,text,text,text,text,jsonb) to anon,authenticated;

-- Public image bucket: only small raster images; no SVG/HTML uploads.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('ad-images','ad-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;

create or replace function public.can_upload_ad_image(object_name text)
returns boolean language sql stable security definer set search_path=public,pg_temp
as $$ select exists(select 1 from public.ads a where a.id::text=split_part(object_name,'/',1) and a.status='pending'); $$;
revoke all on function public.can_upload_ad_image(text) from public;
grant execute on function public.can_upload_ad_image(text) to anon,authenticated;

drop policy if exists "Pending ad owners can upload images" on storage.objects;
create policy "Pending ad owners can upload images" on storage.objects
for insert to anon,authenticated with check (
  bucket_id='ad-images' and public.can_upload_ad_image(name)
  and name !~ '(^|/)\.\.(/|$)'
);
drop policy if exists "Admins can delete ad images" on storage.objects;
create policy "Admins can delete ad images" on storage.objects
for delete to authenticated using (bucket_id='ad-images' and public.is_admin());

create or replace function public.attach_ad_images(p_ad_id uuid,p_paths text[])
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$
declare n integer;
begin
  n=coalesce(cardinality(p_paths),0);
  if n>5 then raise exception 'حداکثر ۵ تصویر مجاز است.' using errcode='22023'; end if;
  if exists(select 1 from unnest(coalesce(p_paths,'{}'::text[])) p where p !~ ('^'||p_ad_id::text||'/[A-Za-z0-9_-]+\.(webp|jpg|jpeg|png)$')) then
    raise exception 'مسیر تصویر معتبر نیست.' using errcode='22023';
  end if;
  update public.ads set image_paths=coalesce(p_paths,'{}'::text[])
  where id=p_ad_id and status='pending';
  if not found then raise exception 'آگهی در انتظار بررسی پیدا نشد.' using errcode='P0002'; end if;
  return true;
end $$;
revoke all on function public.attach_ad_images(uuid,text[]) from public;
grant execute on function public.attach_ad_images(uuid,text[]) to anon,authenticated;

-- مدیر می‌تواند مشخصات ساختاریافته را از پنل ویرایش کند.
grant update (details,image_paths) on public.ads to authenticated;
