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
