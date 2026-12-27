-- Run after 20261228_security_hardening_and_sold_status.sql.
-- This is a rollback-only integration check. It creates temporary test rows,
-- exercises the submission/moderation/sold RPCs, and leaves production data unchanged.
begin;

do $verify$
declare
  test_user uuid;
  native_id uuid;
  owner_divar_id uuid;
  managed_divar_id uuid;
  sold_id uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  result jsonb;
  current_status text;
begin
  select id into test_user from auth.users order by created_at asc limit 1;
  if test_user is null then
    raise exception 'Cannot run sold-status integration check: no Auth user exists in this project.';
  end if;

  if not has_table_privilege('anon','public.ads','SELECT')
    or has_table_privilege('anon','public.ads','INSERT')
    or has_table_privilege('anon','public.ads','UPDATE')
    or has_table_privilege('anon','public.ads','DELETE')
    or has_table_privilege('anon','public.ads','TRUNCATE')
    or has_table_privilege('anon','public.ads','REFERENCES')
    or has_table_privilege('anon','public.ads','TRIGGER') then
    raise exception 'FAIL: anon grants on public.ads are not read-only';
  end if;

  if not has_table_privilege('authenticated','public.ads','SELECT')
    or not has_table_privilege('authenticated','public.ads','UPDATE')
    or not has_table_privilege('authenticated','public.ads','DELETE')
    or has_table_privilege('authenticated','public.ads','INSERT')
    or has_table_privilege('authenticated','public.ads','TRUNCATE')
    or has_table_privilege('authenticated','public.ads','REFERENCES')
    or has_table_privilege('authenticated','public.ads','TRIGGER') then
    raise exception 'FAIL: authenticated grants on public.ads are not least-privilege';
  end if;

  if exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='ads' and cmd='INSERT'
  ) then
    raise exception 'FAIL: a client INSERT policy still exists on public.ads';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='ads' and cmd='UPDATE'
      and policyname='Admins can update ads'
      and coalesce(qual,'') like '%is_admin%'
      and coalesce(with_check,'') like '%is_admin%'
  ) then
    raise exception 'FAIL: admin-only UPDATE RLS policy is missing';
  end if;

  if exists (
    select 1 from pg_constraint
    where conrelid='public.ads'::regclass and conname='ads_status_check'
  ) then
    raise exception 'FAIL: legacy ads_status_check constraint still exists';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid='public.ads'::regclass and conname='ads_status_allowed'
      and pg_get_constraintdef(oid) like '%sold%'
  ) then
    raise exception 'FAIL: status constraint does not allow sold';
  end if;

  if has_function_privilege('anon','public.auto_approve_pending_ads(integer)','EXECUTE')
    or has_function_privilege('authenticated','public.auto_approve_pending_ads(integer)','EXECUTE')
    or not has_function_privilege('service_role','public.auto_approve_pending_ads(integer)','EXECUTE') then
    raise exception 'FAIL: auto-approval function execution grants are incorrect';
  end if;

  if position('a.source=''native''' in pg_get_functiondef('public.auto_approve_pending_ads(integer)'::regprocedure)) > 0 then
    raise exception 'FAIL: native ads remain in automatic approval function';
  end if;

  if not (
    select bool_and(coalesce(proconfig @> array['search_path=""'],false))
    from pg_proc
    where oid in (
      'public.submit_ad(text,text,text,text,text,text,text,text)'::regprocedure,
      'public.submit_ad(text,text,text,text,text,text,text,text,jsonb)'::regprocedure,
      'public.submit_divar_owner_ad(text,text,text,text,text,text,text,text,jsonb,text,boolean)'::regprocedure,
      'public.mark_own_ad_sold(uuid)'::regprocedure,
      'public.auto_approve_pending_ads(integer)'::regprocedure
    )
  ) then
    raise exception 'FAIL: a security-definer RPC does not use an empty search_path';
  end if;

  perform set_config('request.jwt.claims',
    pg_catalog.jsonb_build_object('sub',test_user::text,'role','authenticated')::text,true);
  perform set_config('request.jwt.claim.sub',test_user::text,true);

  native_id := public.submit_ad(
    'آگهی آزمایشی داخلی','املاک','توافقی','مرودشت',
    'توضیحات آزمایشی معتبر برای آزمون امنیتی ثبت آگهی داخلی',
    'کاربر آزمایشی','09120000000','🏠','{}'::jsonb
  );

  if not exists (
    select 1 from public.ads
    where id=native_id and owner_id=test_user and source='native'
      and source_sync_managed is false and status='pending'
  ) then
    raise exception 'FAIL: validated native submission RPC did not create a pending owner-linked ad';
  end if;

  owner_divar_id := public.submit_divar_owner_ad(
    'آگهی آزمایشی دیوار','املاک','توافقی','مرودشت',
    'توضیحات آزمایشی معتبر برای آزمون ثبت لینک دیوار',
    'کاربر آزمایشی','09120000000','🏠','{}'::jsonb,
    'https://divar.ir/v/testslug/OWNERTESTTOKEN12345',true
  );

  if not exists (
    select 1 from public.ads
    where id=owner_divar_id and source='divar'
      and source_sync_managed is false and status='pending'
  ) then
    raise exception 'FAIL: owner-submitted Divar URL was not kept pending/non-managed';
  end if;

  insert into public.ads(
    title,category,price,area,description,seller,phone,icon,status,details,
    source,source_sync_managed,external_id,source_url
  ) values (
    'آگهی آزمایشی همگام‌سازی','املاک','توافقی','مرودشت',
    'توضیحات آزمایشی معتبر برای بررسی مسیر همگام‌سازی مورداعتماد',
    'آگهی‌دهنده دیوار',null,'🏠','pending','{"شهر منبع":"مرودشت"}'::jsonb,
    'divar',true,'SYNCTESTTOKEN12345',
    'https://divar.ir/v/testslug/SYNCTESTTOKEN12345'
  ) returning id into managed_divar_id;

  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  result := public.auto_approve_pending_ads(100);

  select status into current_status from public.ads where id=native_id;
  if current_status <> 'pending' then
    raise exception 'FAIL: native ad was automatically approved';
  end if;

  select status into current_status from public.ads where id=owner_divar_id;
  if current_status <> 'approved' then
    raise exception 'FAIL: owner-consented Divar URL was not approved';
  end if;

  select status into current_status from public.ads where id=managed_divar_id;
  if current_status <> 'approved' then
    raise exception 'FAIL: trusted sync-managed Divar ad was not approved; result=%',result;
  end if;

  insert into public.ads(
    id,title,category,price,area,description,seller,phone,icon,status,details,owner_id,source
  ) values (
    sold_id,'آگهی آزمایشی فروخته‌شده','املاک','توافقی','مرودشت',
    'توضیحات آزمایشی برای تست وضعیت فروخته‌شده','مالک آزمایشی','09120000001','🏠',
    'approved','{}'::jsonb,test_user,'native'
  );

  perform set_config('request.jwt.claims',
    pg_catalog.jsonb_build_object('sub',test_user::text,'role','authenticated')::text,true);
  perform set_config('request.jwt.claim.sub',test_user::text,true);

  if public.mark_own_ad_sold(sold_id) is not true then
    raise exception 'FAIL: mark_own_ad_sold returned false';
  end if;

  select status into current_status from public.ads where id=sold_id;
  if current_status <> 'sold' then
    raise exception 'FAIL: sold status was not persisted';
  end if;

  raise notice 'PASS: ad INSERT grants, source-scoped moderation, RPC submissions, sold status, and SECURITY DEFINER search_path checks passed.';
end;
$verify$;

rollback;
