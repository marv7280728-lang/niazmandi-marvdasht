-- نیازمندی مرودشت: جدول آگهی‌ها با انتشار پس از تأیید مدیر
create extension if not exists pgcrypto;

create table if not exists public.ads (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  price text not null default 'توافقی',
  area text not null default 'مرودشت',
  description text not null default '',
  seller text not null,
  phone text not null,
  icon text not null default '📦',
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

-- محدودیت‌ها به‌شکل تکرارپذیر اعمال می‌شوند تا اجرای دوباره اسکریپت امن باشد.
alter table public.ads
  drop constraint if exists ads_title_length,
  drop constraint if exists ads_category_allowed,
  drop constraint if exists ads_price_length,
  drop constraint if exists ads_area_length,
  drop constraint if exists ads_description_length,
  drop constraint if exists ads_seller_length,
  drop constraint if exists ads_phone_format,
  drop constraint if exists ads_status_allowed;

alter table public.ads
  add constraint ads_title_length check (char_length(title) between 3 and 70),
  add constraint ads_category_allowed check (category in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر')),
  add constraint ads_price_length check (char_length(price) <= 32),
  add constraint ads_area_length check (char_length(area) <= 80),
  add constraint ads_description_length check (char_length(description) <= 700),
  add constraint ads_seller_length check (char_length(seller) between 2 and 60),
  add constraint ads_phone_format check (phone ~ '^09[0-9]{9}$'),
  add constraint ads_status_allowed check (status in ('pending','approved','rejected'));

create index if not exists ads_public_feed_idx
  on public.ads (created_at desc)
  where status = 'approved';

alter table public.ads enable row level security;

-- حذف مجوزهای عمومی پیش‌فرض؛ دسترسی فقط از طریق نقش‌های مشخص‌شده.
revoke all on table public.ads from public;
grant select on public.ads to anon, authenticated;
revoke insert on public.ads from anon, authenticated;
revoke insert (title, category, price, area, description, seller, phone, icon) on public.ads from anon, authenticated;
-- کاربران فقط فیلدهای آگهی را می‌فرستند؛ id، status و created_at فقط از سمت دیتابیس تعیین می‌شوند.
grant insert (title, category, price, area, description, seller, phone, icon)
  on public.ads to anon, authenticated;

-- همه فقط آگهی‌های تأییدشده را می‌بینند.
drop policy if exists "Public can read approved ads" on public.ads;
create policy "Public can read approved ads"
on public.ads for select to anon, authenticated
using (status = 'approved');

-- بازدیدکنندگان فقط می‌توانند آگهی در انتظار بررسی ثبت کنند.
drop policy if exists "Public can submit pending ads" on public.ads;
create policy "Public can submit pending ads"
on public.ads for insert to anon, authenticated
with check (status = 'pending');

-- مدیریت:
-- در Supabase Table Editor، status آگهی موردنظر را از pending به approved تغییر دهید.
-- برای رد آگهی، status را rejected قرار دهید. این کار فقط از حساب مدیر انجام شود.

-- تضمین defaultها حتی اگر جدول از نسخه قدیمی‌تر ساخته شده باشد.
alter table public.ads
  alter column id set default gen_random_uuid(),
  alter column price set default 'توافقی',
  alter column area set default 'مرودشت',
  alter column description set default '',
  alter column icon set default '📦',
  alter column status set default 'pending',
  alter column created_at set default now();

-- ثبت آگهی فقط از مسیر تابع کنترل‌شده انجام می‌شود.
revoke insert on public.ads from anon, authenticated;

create or replace function public.submit_ad(
  p_title text,
  p_category text,
  p_price text,
  p_area text,
  p_description text,
  p_seller text,
  p_phone text,
  p_icon text
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  new_ad_id uuid;
begin
  if char_length(trim(coalesce(p_title, ''))) not between 3 and 70 then
    raise exception 'عنوان آگهی باید بین ۳ تا ۷۰ نویسه باشد.' using errcode = '22023';
  end if;
  if p_category not in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر') then
    raise exception 'دسته‌بندی آگهی معتبر نیست.' using errcode = '22023';
  end if;
  if char_length(trim(coalesce(p_seller, ''))) not between 2 and 60 then
    raise exception 'نام آگهی‌دهنده باید بین ۲ تا ۶۰ نویسه باشد.' using errcode = '22023';
  end if;
  if coalesce(p_phone, '') !~ '^09[0-9]{9}$' then
    raise exception 'شماره موبایل باید با 09 و ۱۱ رقم باشد.' using errcode = '22023';
  end if;
  insert into public.ads (title, category, price, area, description, seller, phone, icon, status)
  values (
    trim(p_title), p_category,
    left(coalesce(nullif(trim(p_price), ''), 'توافقی'), 32),
    left(coalesce(nullif(trim(p_area), ''), 'مرودشت'), 80),
    left(coalesce(p_description, ''), 700),
    trim(p_seller), p_phone, coalesce(nullif(p_icon, ''), '📦'), 'pending'
  ) returning id into new_ad_id;
  return new_ad_id;
end;
$$;

revoke all on function public.submit_ad(text,text,text,text,text,text,text,text) from public;
grant execute on function public.submit_ad(text,text,text,text,text,text,text,text) to anon, authenticated;

-- Admin policies included for fresh installs
create or replace function public.is_admin()
returns boolean language sql stable security invoker
set search_path = public, pg_temp
as $$ select coalesce((auth.jwt()->'app_metadata'->>'role')='admin',false); $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;
revoke update, delete on public.ads from anon, authenticated;
grant select, delete on public.ads to authenticated;
grant update (title,category,price,area,description,seller,phone,icon,status) on public.ads to authenticated;
drop policy if exists "Admins can read all ads" on public.ads;
create policy "Admins can read all ads" on public.ads for select to authenticated using (public.is_admin());
drop policy if exists "Admins can update ads" on public.ads;
create policy "Admins can update ads" on public.ads for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins can delete ads" on public.ads;
create policy "Admins can delete ads" on public.ads for delete to authenticated using (public.is_admin());