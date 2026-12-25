-- Fix PostgreSQL regular-expression escaping for image file extensions.
-- The previous migration used a doubled backslash in SQL string literals,
-- which prevented valid ".webp/.jpg/.jpeg/.png" paths from matching.
begin;

create or replace function public.can_upload_ad_image(object_name text)
returns boolean
language sql stable security definer
set search_path=public,pg_temp
as $$
  select exists(
    select 1 from public.ads a
    where a.id::text=split_part(object_name,'/',1)
      and a.status='pending'
      and (
        a.owner_id=auth.uid()
        or (
          auth.uid() is not null
          and coalesce((auth.jwt()->'app_metadata'->>'role')='admin',false)
        )
      )
      and object_name ~ ('^'||a.id::text||'/[A-Za-z0-9_-]+\.(webp|jpg|jpeg|png)$')
  );
$$;

revoke all on function public.can_upload_ad_image(text) from public,anon;
grant execute on function public.can_upload_ad_image(text) to authenticated;

create or replace function public.attach_ad_images(p_ad_id uuid,p_paths text[])
returns boolean
language plpgsql security definer
set search_path=public,pg_temp
as $$
declare n integer;
begin
  if auth.uid() is null then
    raise exception 'برای افزودن تصویر ابتدا وارد حساب شوید.' using errcode='42501';
  end if;
  n=coalesce(cardinality(p_paths),0);
  if n>5 then
    raise exception 'حداکثر ۵ تصویر مجاز است.' using errcode='22023';
  end if;
  if exists(
    select 1 from unnest(coalesce(p_paths,'{}'::text[])) p
    where p !~ ('^'||p_ad_id::text||'/[A-Za-z0-9_-]+\.(webp|jpg|jpeg|png)$')
  ) then
    raise exception 'مسیر تصویر معتبر نیست.' using errcode='22023';
  end if;
  if exists(
    select 1 from unnest(coalesce(p_paths,'{}'::text[])) p
    where not exists(
      select 1 from storage.objects o
      where o.bucket_id='ad-images' and o.name=p
    )
  ) then
    raise exception 'یکی از تصاویر بارگذاری نشده است.' using errcode='P0002';
  end if;
  update public.ads
  set image_paths=coalesce(p_paths,'{}'::text[])
  where id=p_ad_id and status='pending' and owner_id=auth.uid();
  if not found then
    raise exception 'فقط صاحب حساب آگهی در انتظار بررسی می‌تواند تصاویر را ثبت کند.' using errcode='42501';
  end if;
  return true;
end;
$$;

revoke all on function public.attach_ad_images(uuid,text[]) from public,anon;
grant execute on function public.attach_ad_images(uuid,text[]) to authenticated;

commit;
