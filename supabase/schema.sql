-- نیازمندی مرودشت: جدول آگهی‌ها با انتشار پس از تأیید مدیر
create extension if not exists pgcrypto;

create table if not exists public.ads (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 70),
  category text not null,
  price text not null default 'توافقی',
  area text not null default 'مرودشت',
  description text not null default '',
  seller text not null,
  phone text not null check (phone ~ '^09[0-9]{9}$'),
  icon text not null default '📦',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

alter table public.ads enable row level security;

-- همه فقط آگهی‌های تأییدشده را می‌بینند.
drop policy if exists "Public can read approved ads" on public.ads;
create policy "Public can read approved ads"
on public.ads for select to anon, authenticated
using (status = 'approved');

-- هر بازدیدکننده می‌تواند آگهی برای بررسی ارسال کند؛ امکان انتشار مستقیم ندارد.
drop policy if exists "Public can submit pending ads" on public.ads;
create policy "Public can submit pending ads"
on public.ads for insert to anon, authenticated
with check (status = 'pending');

grant select, insert on public.ads to anon, authenticated;

-- مدیریت آگهی‌ها:
-- در Supabase Table Editor، status آگهی موردنظر را از pending به approved تغییر دهید.
-- برای رد آگهی، status را rejected قرار دهید. این کار فقط از حساب مدیر انجام شود.
