-- Free advanced marketplace features. Additive and safe to re-run.
create extension if not exists pgcrypto;
alter table public.ads add column if not exists owner_id uuid references auth.users(id) on delete set null;
alter table public.ads add column if not exists details jsonb not null default '{}'::jsonb;
alter table public.ads add column if not exists image_paths text[] not null default '{}'::text[];

-- Ensure account ownership is captured at submission even if the earlier account migration was skipped.
create or replace function public.submit_ad(
 p_title text,p_category text,p_price text,p_area text,p_description text,
 p_seller text,p_phone text,p_icon text,p_details jsonb
) returns uuid language plpgsql security definer set search_path=public,pg_temp
as $
declare new_id uuid;
begin
 if char_length(trim(coalesce(p_title,''))) not between 3 and 70
  or char_length(trim(coalesce(p_seller,''))) not between 2 and 60
  or coalesce(p_phone,'') !~ '^09[0-9]{9}
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('ad-images','ad-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;

create or replace function public.is_admin()
returns boolean language sql stable security invoker
set search_path=public,pg_temp
as $$ select coalesce((auth.jwt()->'app_metadata'->>'role')='admin',false); $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Owner-only image upload. Anonymous ads can still be posted, but image upload requires an account.
create or replace function public.can_upload_ad_image(object_name text)
returns boolean language sql stable security definer set search_path=public,pg_temp
as $$
 select exists(
   select 1 from public.ads a
   where a.id::text=split_part(object_name,'/',1)
     and a.status='pending'
     and (a.owner_id=auth.uid() or (auth.uid() is not null and public.is_admin()))
 );
$$;
revoke all on function public.can_upload_ad_image(text) from public;
grant execute on function public.can_upload_ad_image(text) to authenticated;
drop policy if exists "Pending ad owners can upload images" on storage.objects;
create policy "Pending ad owners can upload images"
on storage.objects for insert to authenticated
with check (bucket_id='ad-images' and public.can_upload_ad_image(name) and name !~ '(^|/)\.\.(/|$)');

create or replace function public.attach_ad_images(p_ad_id uuid,p_paths text[])
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$
declare n integer;
begin
 if auth.uid() is null then raise exception 'برای افزودن تصویر ابتدا وارد حساب شوید.' using errcode='42501'; end if;
 n=coalesce(cardinality(p_paths),0);
 if n>5 then raise exception 'حداکثر ۵ تصویر مجاز است.' using errcode='22023'; end if;
 if exists(select 1 from unnest(coalesce(p_paths,'{}'::text[])) p
   where p !~ ('^'||p_ad_id::text||'/[A-Za-z0-9_-]+\.(webp|jpg|jpeg|png)$')) then
   raise exception 'مسیر تصویر معتبر نیست.' using errcode='22023';
 end if;
 update public.ads set image_paths=coalesce(p_paths,'{}'::text[])
 where id=p_ad_id and status='pending'
   and (owner_id=auth.uid() or public.is_admin());
 if not found then raise exception 'فقط صاحب آگهی در انتظار بررسی می‌تواند تصاویر را ثبت کند.' using errcode='42501'; end if;
 return true;
end $$;
revoke all on function public.attach_ad_images(uuid,text[]) from public;
grant execute on function public.attach_ad_images(uuid,text[]) to authenticated;

-- Editing an owned ad always returns it to moderation, including edits to published ads.
create or replace function public.edit_own_ad(
 p_ad_id uuid,p_title text,p_category text,p_price text,p_area text,
 p_description text,p_seller text,p_phone text,p_details jsonb
) returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$
begin
 if auth.uid() is null then raise exception 'ابتدا وارد حساب شوید.' using errcode='42501'; end if;
 if char_length(trim(coalesce(p_title,''))) not between 3 and 70
   or char_length(trim(coalesce(p_seller,''))) not between 2 and 60
   or coalesce(p_phone,'') !~ '^09[0-9]{9}$'
   or p_category not in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر')
   or jsonb_typeof(coalesce(p_details,'{}'::jsonb)) <> 'object'
   or pg_column_size(coalesce(p_details,'{}'::jsonb)) > 8192 then
   raise exception 'اطلاعات آگهی معتبر نیست.' using errcode='22023';
 end if;
 update public.ads set title=trim(p_title),category=p_category,
   price=left(coalesce(nullif(trim(p_price),''),'توافقی'),32),
   area=left(coalesce(nullif(trim(p_area),''),'مرودشت'),80),
   description=left(coalesce(p_description,''),700),seller=trim(p_seller),
   phone=p_phone,details=coalesce(p_details,'{}'::jsonb),status='pending'
 where id=p_ad_id and owner_id=auth.uid() and status in ('pending','rejected','approved');
 if not found then raise exception 'آگهی متعلق به این حساب نیست یا قابل ویرایش نیست.' using errcode='42501'; end if;
 return true;
end $$;
revoke all on function public.edit_own_ad(uuid,text,text,text,text,text,text,text,jsonb) from public;
grant execute on function public.edit_own_ad(uuid,text,text,text,text,text,text,text,jsonb) to authenticated;

-- Mark as sold without deleting the listing.
alter table public.ads drop constraint if exists ads_status_allowed;
alter table public.ads add constraint ads_status_allowed check(status in ('pending','approved','rejected','sold'));
create or replace function public.mark_own_ad_sold(p_ad_id uuid)
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$
begin
 update public.ads set status='sold'
 where id=p_ad_id and owner_id=auth.uid() and status='approved';
 if not found then raise exception 'آگهی منتشرشده متعلق به این حساب پیدا نشد.' using errcode='42501'; end if;
 return true;
end $$;
revoke all on function public.mark_own_ad_sold(uuid) from public;
grant execute on function public.mark_own_ad_sold(uuid) to authenticated;

drop policy if exists "Owners can read own ads" on public.ads;
create policy "Owners can read own ads" on public.ads for select to authenticated using (owner_id=auth.uid());
drop policy if exists "Owners can delete own ads" on public.ads;
create policy "Owners can delete own ads" on public.ads for delete to authenticated using (owner_id=auth.uid() and status in ('pending','rejected','sold'));
grant delete on public.ads to authenticated;

-- Abuse reports: only administrators can read or resolve reports.
create table if not exists public.ad_reports(
 id uuid primary key default gen_random_uuid(),
 ad_id uuid not null references public.ads(id) on delete cascade,
 reporter_id uuid references auth.users(id) on delete set null,
 reason text not null check(reason in ('اطلاعات نادرست','آگهی تکراری','کلاهبرداری یا مورد مشکوک','محتوای نامناسب','سایر')),
 description text not null default '' check(char_length(description)<=500),
 status text not null default 'pending' check(status in ('pending','reviewed','dismissed')),
 admin_note text not null default '',
 created_at timestamptz not null default now()
);
create index if not exists ad_reports_pending_idx on public.ad_reports(created_at desc) where status='pending';
alter table public.ad_reports enable row level security;
revoke all on public.ad_reports from public,anon,authenticated;
grant select,update on public.ad_reports to authenticated;
drop policy if exists "Admins read reports" on public.ad_reports;
create policy "Admins read reports" on public.ad_reports for select to authenticated using(public.is_admin());
drop policy if exists "Admins resolve reports" on public.ad_reports;
create policy "Admins resolve reports" on public.ad_reports for update to authenticated using(public.is_admin()) with check(public.is_admin());

create or replace function public.submit_ad_report(p_ad_id uuid,p_reason text,p_description text default '')
returns uuid language plpgsql security definer set search_path=public,pg_temp
as $$
declare rid uuid;
begin
 if auth.uid() is null then raise exception 'برای گزارش آگهی ابتدا وارد حساب شوید.' using errcode='42501'; end if;
 if p_reason not in ('اطلاعات نادرست','آگهی تکراری','کلاهبرداری یا مورد مشکوک','محتوای نامناسب','سایر')
   or char_length(coalesce(p_description,''))>500 then raise exception 'گزارش معتبر نیست.' using errcode='22023'; end if;
 if not exists(select 1 from public.ads where id=p_ad_id and status='approved') then
   raise exception 'آگهی منتشرشده پیدا نشد.' using errcode='P0002';
 end if;
 if exists(select 1 from public.ads where id=p_ad_id and owner_id=auth.uid()) then
   raise exception 'نمی‌توانید آگهی خودتان را گزارش کنید.' using errcode='22023';
 end if;
 if exists(select 1 from public.ad_reports where ad_id=p_ad_id and reporter_id=auth.uid() and created_at>now()-interval '24 hours') then
   raise exception 'برای این آگهی در ۲۴ ساعت گذشته گزارش ثبت کرده‌اید.' using errcode='23505';
 end if;
 insert into public.ad_reports(ad_id,reporter_id,reason,description)
 values(p_ad_id,auth.uid(),p_reason,left(coalesce(p_description,''),500)) returning id into rid;
 return rid;
end $$;
revoke all on function public.submit_ad_report(uuid,text,text) from public;
grant execute on function public.submit_ad_report(uuid,text,text) to authenticated;

-- Private buyer/seller conversations. No direct client-side writes.
create table if not exists public.ad_conversations(
 id uuid primary key default gen_random_uuid(),
 ad_id uuid not null references public.ads(id) on delete cascade,
 buyer_id uuid not null references auth.users(id) on delete cascade,
 seller_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 last_message_at timestamptz not null default now(),
 unique(ad_id,buyer_id),
 check(buyer_id<>seller_id)
);
create table if not exists public.ad_messages(
 id uuid primary key default gen_random_uuid(),
 conversation_id uuid not null references public.ad_conversations(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(body) between 1 and 2000),
 created_at timestamptz not null default now(),
 read_at timestamptz
);
create index if not exists ad_messages_conversation_idx on public.ad_messages(conversation_id,created_at);
alter table public.ad_conversations enable row level security;
alter table public.ad_messages enable row level security;
revoke all on public.ad_conversations,public.ad_messages from public,anon,authenticated;
grant select on public.ad_conversations,public.ad_messages to authenticated;
drop policy if exists "Conversation participants read" on public.ad_conversations;
create policy "Conversation participants read" on public.ad_conversations for select to authenticated
using(auth.uid()=buyer_id or auth.uid()=seller_id);
drop policy if exists "Message participants read" on public.ad_messages;
create policy "Message participants read" on public.ad_messages for select to authenticated
using(exists(select 1 from public.ad_conversations c where c.id=conversation_id and (auth.uid()=c.buyer_id or auth.uid()=c.seller_id)));

create or replace function public.open_ad_conversation(p_ad_id uuid)
returns uuid language plpgsql security definer set search_path=public,pg_temp
as $$
declare cid uuid; sid uuid;
begin
 if auth.uid() is null then raise exception 'برای ارسال پیام ابتدا وارد حساب شوید.' using errcode='42501'; end if;
 select owner_id into sid from public.ads where id=p_ad_id and status='approved';
 if sid is null then raise exception 'فروشنده برای این آگهی حساب کاربری فعال ندارد.' using errcode='P0002'; end if;
 if sid=auth.uid() then raise exception 'نمی‌توانید به آگهی خودتان پیام بدهید.' using errcode='22023'; end if;
 insert into public.ad_conversations(ad_id,buyer_id,seller_id)
 values(p_ad_id,auth.uid(),sid)
 on conflict(ad_id,buyer_id) do update set last_message_at=public.ad_conversations.last_message_at
 returning id into cid;
 return cid;
end $$;
revoke all on function public.open_ad_conversation(uuid) from public;
grant execute on function public.open_ad_conversation(uuid) to authenticated;

create or replace function public.send_ad_message(p_conversation_id uuid,p_body text)
returns uuid language plpgsql security definer set search_path=public,pg_temp
as $$
declare mid uuid;
begin
 if auth.uid() is null then raise exception 'ابتدا وارد حساب شوید.' using errcode='42501'; end if;
 if char_length(trim(coalesce(p_body,''))) not between 1 and 2000 then raise exception 'متن پیام باید بین ۱ تا ۲۰۰۰ نویسه باشد.' using errcode='22023'; end if;
 if not exists(select 1 from public.ad_conversations where id=p_conversation_id and (buyer_id=auth.uid() or seller_id=auth.uid())) then
  raise exception 'گفت‌وگو در دسترس نیست.' using errcode='42501';
 end if;
 if (select count(*) from public.ad_messages where sender_id=auth.uid() and created_at>now()-interval '1 minute')>=10 then
  raise exception 'برای جلوگیری از هرزنامه، کمی بعد دوباره پیام بدهید.' using errcode='P0001';
 end if;
 insert into public.ad_messages(conversation_id,sender_id,body) values(p_conversation_id,auth.uid(),trim(p_body)) returning id into mid;
 update public.ad_conversations set last_message_at=now() where id=p_conversation_id;
 return mid;
end $$;
revoke all on function public.send_ad_message(uuid,text) from public;
grant execute on function public.send_ad_message(uuid,text) to authenticated;

create or replace function public.mark_ad_messages_read(p_conversation_id uuid)
returns integer language plpgsql security definer set search_path=public,pg_temp
as $$
declare n integer;
begin
 if not exists(select 1 from public.ad_conversations where id=p_conversation_id and (buyer_id=auth.uid() or seller_id=auth.uid())) then
  raise exception 'گفت‌وگو در دسترس نیست.' using errcode='42501';
 end if;
 update public.ad_messages set read_at=now()
 where conversation_id=p_conversation_id and sender_id<>auth.uid() and read_at is null;
 get diagnostics n=row_count;
 return n;
end $$;
revoke all on function public.mark_ad_messages_read(uuid) from public;
grant execute on function public.mark_ad_messages_read(uuid) to authenticated;

create or replace function public.admin_resolve_ad_report(p_report_id uuid,p_status text,p_note text default '')
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$
begin
 if not public.is_admin() then raise exception 'دسترسی مدیر لازم است.' using errcode='42501'; end if;
 if p_status not in ('reviewed','dismissed') then raise exception 'وضعیت معتبر نیست.' using errcode='22023'; end if;
 update public.ad_reports set status=p_status,admin_note=left(coalesce(p_note,''),500)
 where id=p_report_id;
 return found;
end $$;
revoke all on function public.admin_resolve_ad_report(uuid,text,text) from public;
grant execute on function public.admin_resolve_ad_report(uuid,text,text) to authenticated;

  or p_category not in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر')
  or jsonb_typeof(coalesce(p_details,'{}'::jsonb)) <> 'object'
  or pg_column_size(coalesce(p_details,'{}'::jsonb)) > 8192 then
  raise exception 'اطلاعات آگهی معتبر نیست.' using errcode='22023';
 end if;
 insert into public.ads(title,category,price,area,description,seller,phone,icon,status,details,owner_id)
 values(trim(p_title),p_category,left(coalesce(nullif(trim(p_price),''),'توافقی'),32),
  left(coalesce(nullif(trim(p_area),''),'مرودشت'),80),left(coalesce(p_description,''),700),
  trim(p_seller),p_phone,coalesce(nullif(p_icon,''),'📦'),'pending',
  coalesce(p_details,'{}'::jsonb),auth.uid())
 returning id into new_id;
 return new_id;
end $;
revoke all on function public.submit_ad(text,text,text,text,text,text,text,text,jsonb) from public;
grant execute on function public.submit_ad(text,text,text,text,text,text,text,text,jsonb) to anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('ad-images','ad-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;

create or replace function public.is_admin()
returns boolean language sql stable security invoker
set search_path=public,pg_temp
as $$ select coalesce((auth.jwt()->'app_metadata'->>'role')='admin',false); $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Owner-only image upload. Anonymous ads can still be posted, but image upload requires an account.
create or replace function public.can_upload_ad_image(object_name text)
returns boolean language sql stable security definer set search_path=public,pg_temp
as $$
 select exists(
   select 1 from public.ads a
   where a.id::text=split_part(object_name,'/',1)
     and a.status='pending'
     and (a.owner_id=auth.uid() or (auth.uid() is not null and public.is_admin()))
 );
$$;
revoke all on function public.can_upload_ad_image(text) from public;
grant execute on function public.can_upload_ad_image(text) to authenticated;
drop policy if exists "Pending ad owners can upload images" on storage.objects;
create policy "Pending ad owners can upload images"
on storage.objects for insert to authenticated
with check (bucket_id='ad-images' and public.can_upload_ad_image(name) and name !~ '(^|/)\.\.(/|$)');

create or replace function public.attach_ad_images(p_ad_id uuid,p_paths text[])
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$
declare n integer;
begin
 if auth.uid() is null then raise exception 'برای افزودن تصویر ابتدا وارد حساب شوید.' using errcode='42501'; end if;
 n=coalesce(cardinality(p_paths),0);
 if n>5 then raise exception 'حداکثر ۵ تصویر مجاز است.' using errcode='22023'; end if;
 if exists(select 1 from unnest(coalesce(p_paths,'{}'::text[])) p
   where p !~ ('^'||p_ad_id::text||'/[A-Za-z0-9_-]+\.(webp|jpg|jpeg|png)$')) then
   raise exception 'مسیر تصویر معتبر نیست.' using errcode='22023';
 end if;
 update public.ads set image_paths=coalesce(p_paths,'{}'::text[])
 where id=p_ad_id and status='pending'
   and (owner_id=auth.uid() or public.is_admin());
 if not found then raise exception 'فقط صاحب آگهی در انتظار بررسی می‌تواند تصاویر را ثبت کند.' using errcode='42501'; end if;
 return true;
end $$;
revoke all on function public.attach_ad_images(uuid,text[]) from public;
grant execute on function public.attach_ad_images(uuid,text[]) to authenticated;

-- Editing an owned ad always returns it to moderation, including edits to published ads.
create or replace function public.edit_own_ad(
 p_ad_id uuid,p_title text,p_category text,p_price text,p_area text,
 p_description text,p_seller text,p_phone text,p_details jsonb
) returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$
begin
 if auth.uid() is null then raise exception 'ابتدا وارد حساب شوید.' using errcode='42501'; end if;
 if char_length(trim(coalesce(p_title,''))) not between 3 and 70
   or char_length(trim(coalesce(p_seller,''))) not between 2 and 60
   or coalesce(p_phone,'') !~ '^09[0-9]{9}$'
   or p_category not in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر')
   or jsonb_typeof(coalesce(p_details,'{}'::jsonb)) <> 'object'
   or pg_column_size(coalesce(p_details,'{}'::jsonb)) > 8192 then
   raise exception 'اطلاعات آگهی معتبر نیست.' using errcode='22023';
 end if;
 update public.ads set title=trim(p_title),category=p_category,
   price=left(coalesce(nullif(trim(p_price),''),'توافقی'),32),
   area=left(coalesce(nullif(trim(p_area),''),'مرودشت'),80),
   description=left(coalesce(p_description,''),700),seller=trim(p_seller),
   phone=p_phone,details=coalesce(p_details,'{}'::jsonb),status='pending'
 where id=p_ad_id and owner_id=auth.uid() and status in ('pending','rejected','approved');
 if not found then raise exception 'آگهی متعلق به این حساب نیست یا قابل ویرایش نیست.' using errcode='42501'; end if;
 return true;
end $$;
revoke all on function public.edit_own_ad(uuid,text,text,text,text,text,text,text,jsonb) from public;
grant execute on function public.edit_own_ad(uuid,text,text,text,text,text,text,text,jsonb) to authenticated;

-- Mark as sold without deleting the listing.
alter table public.ads drop constraint if exists ads_status_allowed;
alter table public.ads add constraint ads_status_allowed check(status in ('pending','approved','rejected','sold'));
create or replace function public.mark_own_ad_sold(p_ad_id uuid)
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$
begin
 update public.ads set status='sold'
 where id=p_ad_id and owner_id=auth.uid() and status='approved';
 if not found then raise exception 'آگهی منتشرشده متعلق به این حساب پیدا نشد.' using errcode='42501'; end if;
 return true;
end $$;
revoke all on function public.mark_own_ad_sold(uuid) from public;
grant execute on function public.mark_own_ad_sold(uuid) to authenticated;

drop policy if exists "Owners can read own ads" on public.ads;
create policy "Owners can read own ads" on public.ads for select to authenticated using (owner_id=auth.uid());
drop policy if exists "Owners can delete own ads" on public.ads;
create policy "Owners can delete own ads" on public.ads for delete to authenticated using (owner_id=auth.uid() and status in ('pending','rejected','sold'));
grant delete on public.ads to authenticated;

-- Abuse reports: only administrators can read or resolve reports.
create table if not exists public.ad_reports(
 id uuid primary key default gen_random_uuid(),
 ad_id uuid not null references public.ads(id) on delete cascade,
 reporter_id uuid references auth.users(id) on delete set null,
 reason text not null check(reason in ('اطلاعات نادرست','آگهی تکراری','کلاهبرداری یا مورد مشکوک','محتوای نامناسب','سایر')),
 description text not null default '' check(char_length(description)<=500),
 status text not null default 'pending' check(status in ('pending','reviewed','dismissed')),
 admin_note text not null default '',
 created_at timestamptz not null default now()
);
create index if not exists ad_reports_pending_idx on public.ad_reports(created_at desc) where status='pending';
alter table public.ad_reports enable row level security;
revoke all on public.ad_reports from public,anon,authenticated;
grant select,update on public.ad_reports to authenticated;
drop policy if exists "Admins read reports" on public.ad_reports;
create policy "Admins read reports" on public.ad_reports for select to authenticated using(public.is_admin());
drop policy if exists "Admins resolve reports" on public.ad_reports;
create policy "Admins resolve reports" on public.ad_reports for update to authenticated using(public.is_admin()) with check(public.is_admin());

create or replace function public.submit_ad_report(p_ad_id uuid,p_reason text,p_description text default '')
returns uuid language plpgsql security definer set search_path=public,pg_temp
as $$
declare rid uuid;
begin
 if auth.uid() is null then raise exception 'برای گزارش آگهی ابتدا وارد حساب شوید.' using errcode='42501'; end if;
 if p_reason not in ('اطلاعات نادرست','آگهی تکراری','کلاهبرداری یا مورد مشکوک','محتوای نامناسب','سایر')
   or char_length(coalesce(p_description,''))>500 then raise exception 'گزارش معتبر نیست.' using errcode='22023'; end if;
 if not exists(select 1 from public.ads where id=p_ad_id and status='approved') then
   raise exception 'آگهی منتشرشده پیدا نشد.' using errcode='P0002';
 end if;
 if exists(select 1 from public.ad_reports where ad_id=p_ad_id and reporter_id=auth.uid() and created_at>now()-interval '24 hours') then
   raise exception 'برای این آگهی در ۲۴ ساعت گذشته گزارش ثبت کرده‌اید.' using errcode='23505';
 end if;
 insert into public.ad_reports(ad_id,reporter_id,reason,description)
 values(p_ad_id,auth.uid(),p_reason,left(coalesce(p_description,''),500)) returning id into rid;
 return rid;
end $$;
revoke all on function public.submit_ad_report(uuid,text,text) from public;
grant execute on function public.submit_ad_report(uuid,text,text) to authenticated;

-- Private buyer/seller conversations. No direct client-side writes.
create table if not exists public.ad_conversations(
 id uuid primary key default gen_random_uuid(),
 ad_id uuid not null references public.ads(id) on delete cascade,
 buyer_id uuid not null references auth.users(id) on delete cascade,
 seller_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 last_message_at timestamptz not null default now(),
 unique(ad_id,buyer_id),
 check(buyer_id<>seller_id)
);
create table if not exists public.ad_messages(
 id uuid primary key default gen_random_uuid(),
 conversation_id uuid not null references public.ad_conversations(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(body) between 1 and 2000),
 created_at timestamptz not null default now(),
 read_at timestamptz
);
create index if not exists ad_messages_conversation_idx on public.ad_messages(conversation_id,created_at);
alter table public.ad_conversations enable row level security;
alter table public.ad_messages enable row level security;
revoke all on public.ad_conversations,public.ad_messages from public,anon,authenticated;
grant select on public.ad_conversations,public.ad_messages to authenticated;
drop policy if exists "Conversation participants read" on public.ad_conversations;
create policy "Conversation participants read" on public.ad_conversations for select to authenticated
using(auth.uid()=buyer_id or auth.uid()=seller_id);
drop policy if exists "Message participants read" on public.ad_messages;
create policy "Message participants read" on public.ad_messages for select to authenticated
using(exists(select 1 from public.ad_conversations c where c.id=conversation_id and (auth.uid()=c.buyer_id or auth.uid()=c.seller_id)));

create or replace function public.open_ad_conversation(p_ad_id uuid)
returns uuid language plpgsql security definer set search_path=public,pg_temp
as $$
declare cid uuid; sid uuid;
begin
 if auth.uid() is null then raise exception 'برای ارسال پیام ابتدا وارد حساب شوید.' using errcode='42501'; end if;
 select owner_id into sid from public.ads where id=p_ad_id and status='approved';
 if sid is null then raise exception 'فروشنده برای این آگهی حساب کاربری فعال ندارد.' using errcode='P0002'; end if;
 if sid=auth.uid() then raise exception 'نمی‌توانید به آگهی خودتان پیام بدهید.' using errcode='22023'; end if;
 insert into public.ad_conversations(ad_id,buyer_id,seller_id)
 values(p_ad_id,auth.uid(),sid)
 on conflict(ad_id,buyer_id) do update set last_message_at=public.ad_conversations.last_message_at
 returning id into cid;
 return cid;
end $$;
revoke all on function public.open_ad_conversation(uuid) from public;
grant execute on function public.open_ad_conversation(uuid) to authenticated;

create or replace function public.send_ad_message(p_conversation_id uuid,p_body text)
returns uuid language plpgsql security definer set search_path=public,pg_temp
as $$
declare mid uuid;
begin
 if auth.uid() is null then raise exception 'ابتدا وارد حساب شوید.' using errcode='42501'; end if;
 if char_length(trim(coalesce(p_body,''))) not between 1 and 2000 then raise exception 'متن پیام باید بین ۱ تا ۲۰۰۰ نویسه باشد.' using errcode='22023'; end if;
 if not exists(select 1 from public.ad_conversations where id=p_conversation_id and (buyer_id=auth.uid() or seller_id=auth.uid())) then
  raise exception 'گفت‌وگو در دسترس نیست.' using errcode='42501';
 end if;
 insert into public.ad_messages(conversation_id,sender_id,body) values(p_conversation_id,auth.uid(),trim(p_body)) returning id into mid;
 update public.ad_conversations set last_message_at=now() where id=p_conversation_id;
 return mid;
end $$;
revoke all on function public.send_ad_message(uuid,text) from public;
grant execute on function public.send_ad_message(uuid,text) to authenticated;

create or replace function public.mark_ad_messages_read(p_conversation_id uuid)
returns integer language plpgsql security definer set search_path=public,pg_temp
as $$
declare n integer;
begin
 if not exists(select 1 from public.ad_conversations where id=p_conversation_id and (buyer_id=auth.uid() or seller_id=auth.uid())) then
  raise exception 'گفت‌وگو در دسترس نیست.' using errcode='42501';
 end if;
 update public.ad_messages set read_at=now()
 where conversation_id=p_conversation_id and sender_id<>auth.uid() and read_at is null;
 get diagnostics n=row_count;
 return n;
end $$;
revoke all on function public.mark_ad_messages_read(uuid) from public;
grant execute on function public.mark_ad_messages_read(uuid) to authenticated;

create or replace function public.admin_resolve_ad_report(p_report_id uuid,p_status text,p_note text default '')
returns boolean language plpgsql security definer set search_path=public,pg_temp
as $$
begin
 if not public.is_admin() then raise exception 'دسترسی مدیر لازم است.' using errcode='42501'; end if;
 if p_status not in ('reviewed','dismissed') then raise exception 'وضعیت معتبر نیست.' using errcode='22023'; end if;
 update public.ad_reports set status=p_status,admin_note=left(coalesce(p_note,''),500)
 where id=p_report_id;
 return found;
end $$;
revoke all on function public.admin_resolve_ad_report(uuid,text,text) from public;
grant execute on function public.admin_resolve_ad_report(uuid,text,text) to authenticated;
