-- نیازمندی مرودشت · سخت‌سازی محدودیت نرخ پیام و گزارش
-- 2026-12-30
-- مهاجرت افزایشی؛ داده‌ها و سیاست‌های موجود را حذف یا بازنویسی نمی‌کند.
-- قفل تراکنشی باعث می‌شود درخواست‌های هم‌زمان نتوانند از سقف‌های موجود عبور کنند.

begin;

-- ایندکس‌های کمکی برای پنجره‌های محدودیت نرخ.
create index if not exists ad_messages_sender_created_idx
  on public.ad_messages(sender_id, created_at desc);

create index if not exists ad_reports_ad_reporter_created_idx
  on public.ad_reports(ad_id, reporter_id, created_at desc);

-- محدودیت ۱۰ پیام در دقیقه را در برابر درخواست‌های هم‌زمان اتمیک می‌کند.
create or replace function public.send_ad_message(p_conversation_id uuid,p_body text)
returns uuid
language plpgsql security definer set search_path=public,pg_temp
as $$
declare mid uuid; uid uuid;
begin
  uid := auth.uid();
  if uid is null then raise exception 'ابتدا وارد حساب شوید.' using errcode='42501'; end if;
  if char_length(trim(coalesce(p_body,''))) not between 1 and 2000 then
    raise exception 'متن پیام باید بین ۱ تا ۲۰۰۰ نویسه باشد.' using errcode='22023';
  end if;
  if not exists(select 1 from public.ad_conversations
    where id=p_conversation_id and (buyer_id=uid or seller_id=uid)) then
    raise exception 'گفت‌وگو در دسترس نیست.' using errcode='42501';
  end if;

  -- تمام ارسال‌های یک کاربر در تراکنش‌های جداگانه به ترتیب بررسی می‌شوند.
  perform pg_advisory_xact_lock(hashtextextended(uid::text,0));

  if (select count(*) from public.ad_messages
    where sender_id=uid and created_at>now()-interval '1 minute')>=10 then
    raise exception 'برای جلوگیری از هرزنامه، کمی بعد دوباره پیام بدهید.' using errcode='P0001';
  end if;

  insert into public.ad_messages(conversation_id,sender_id,body)
  values(p_conversation_id,uid,trim(p_body))
  returning id into mid;
  update public.ad_conversations set last_message_at=now() where id=p_conversation_id;
  return mid;
end;
$$;
revoke all on function public.send_ad_message(uuid,text) from public,anon;
grant execute on function public.send_ad_message(uuid,text) to authenticated;

-- محدودیت گزارش تکراری در ۲۴ ساعت را در برابر ارسال‌های هم‌زمان اتمیک می‌کند.
create or replace function public.submit_ad_report(p_ad_id uuid,p_reason text,p_description text default '')
returns uuid
language plpgsql security definer set search_path=public,pg_temp
as $$
declare rid uuid; uid uuid;
begin
  uid := auth.uid();
  if uid is null then raise exception 'برای گزارش آگهی ابتدا وارد حساب شوید.' using errcode='42501'; end if;
  if p_reason not in ('اطلاعات نادرست','آگهی تکراری','کلاهبرداری یا مورد مشکوک','محتوای نامناسب','سایر')
    or char_length(coalesce(p_description,''))>500 then
    raise exception 'گزارش معتبر نیست.' using errcode='22023';
  end if;
  if not exists(select 1 from public.ads where id=p_ad_id and status='approved') then
    raise exception 'آگهی منتشرشده پیدا نشد.' using errcode='P0002';
  end if;

  -- قفل اختصاصی هر کاربر/آگهی؛ گزارش‌های آگهی‌های دیگر مستقل می‌مانند.
  perform pg_advisory_xact_lock(hashtextextended(uid::text||':'||p_ad_id::text,0));

  if exists(select 1 from public.ad_reports
    where ad_id=p_ad_id and reporter_id=uid
      and created_at>now()-interval '24 hours') then
    raise exception 'برای این آگهی در ۲۴ ساعت گذشته گزارش ثبت کرده‌اید.' using errcode='23505';
  end if;
  insert into public.ad_reports(ad_id,reporter_id,reason,description)
  values(p_ad_id,uid,p_reason,left(coalesce(p_description,''),500))
  returning id into rid;
  return rid;
end;
$$;
revoke all on function public.submit_ad_report(uuid,text,text) from public,anon;
grant execute on function public.submit_ad_report(uuid,text,text) to authenticated;

commit;
