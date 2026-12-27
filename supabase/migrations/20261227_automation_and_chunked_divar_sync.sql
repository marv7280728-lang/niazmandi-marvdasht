-- Safe, resumable Divar category chunks and conservative automatic ad moderation.
begin;

create table if not exists public.divar_sync_category_progress (
  run_id uuid not null references public.divar_sync_runs(run_id) on delete cascade,
  page_index integer not null check (page_index between 0 and 8),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items)='array'),
  next_offset integer not null default 0 check (next_offset >= 0),
  scanned_count integer not null default 0 check (scanned_count >= 0),
  complete boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (run_id,page_index)
);
alter table public.divar_sync_category_progress enable row level security;
revoke all on public.divar_sync_category_progress from public,anon,authenticated;
grant all on public.divar_sync_category_progress to service_role;

create table if not exists public.ad_auto_moderation_log (
  id bigint generated always as identity primary key,
  ad_id uuid not null references public.ads(id) on delete cascade,
  action text not null check (action in ('approved')),
  reason text not null,
  created_at timestamptz not null default now()
);
create index if not exists ad_auto_moderation_log_ad_created_idx
  on public.ad_auto_moderation_log(ad_id,created_at desc);
alter table public.ad_auto_moderation_log enable row level security;
revoke all on public.ad_auto_moderation_log from public,anon,authenticated;
grant all on public.ad_auto_moderation_log to service_role;

create or replace function public.auto_approve_pending_ads(p_limit integer default 50)
returns jsonb
language plpgsql
security definer
set search_path=public,pg_temp
as $function$
declare
  candidate record;
  approved_count integer := 0;
  checked_count integer := 0;
  approval_reason text := 'اعتبارسنجی خودکار: اطلاعات پایه کامل، محدوده مرودشت، بدون گزارش تخلف و بدون تکرار مشابه.';
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'این عملیات فقط برای زمان‌بند مورد اعتماد مجاز است.' using errcode='42501';
  end if;

  for candidate in
    select a.id
    from public.ads a
    where a.status='pending'
      and a.created_at >= now()-interval '14 days'
      and char_length(trim(a.title)) between 3 and 70
      and a.category in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر')
      and char_length(trim(a.area)) between 2 and 80
      and a.area ilike '%مرودشت%'
      and char_length(trim(a.seller)) between 2 and 60
      and coalesce(a.phone,'') ~ '^09[0-9]{9}$'
      and char_length(trim(coalesce(a.description,''))) >= 20
      and jsonb_typeof(coalesce(a.details,'{}'::jsonb))='object'
      and not exists (select 1 from public.ad_reports r where r.ad_id=a.id)
      and (
        (a.source='native' and not a.source_sync_managed)
        or
        (a.source='divar'
          and not a.source_sync_managed
          and a.owner_id is not null
          and a.details->>'اجازه انتشار'='تأیید توسط ارسال‌کننده')
      )
      and not exists (
        select 1 from public.ads other
        where other.id<>a.id
          and other.status in ('pending','approved')
          and other.phone=a.phone
          and other.created_at >= now()-interval '30 days'
          and lower(regexp_replace(trim(other.title),'[[:space:][:punct:]]','','g'))
              = lower(regexp_replace(trim(a.title),'[[:space:][:punct:]]','','g'))
      )
    order by a.created_at asc
    limit greatest(1,least(coalesce(p_limit,50),100))
    for update of a skip locked
  loop
    checked_count := checked_count + 1;
    update public.ads set status='approved'
    where id=candidate.id and status='pending';
    if found then
      insert into public.ad_auto_moderation_log(ad_id,action,reason)
      values(candidate.id,'approved',approval_reason);
      approved_count := approved_count + 1;
    end if;
  end loop;

  return jsonb_build_object(
    'checked',checked_count,
    'approved',approved_count,
    'policy','native_or_owner_consented_divar_only',
    'manual_review_required_for_all_other_ads',true
  );
end;
$function$;

revoke all on function public.auto_approve_pending_ads(integer) from public,anon,authenticated;
grant execute on function public.auto_approve_pending_ads(integer) to service_role;

commit;
