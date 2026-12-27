begin;
select plan(17);

select ok(not has_table_privilege('anon','public.ads','INSERT'),
  'anon cannot insert directly into ads');
select ok(not has_table_privilege('authenticated','public.ads','INSERT'),
  'authenticated cannot insert directly into ads');
select ok(not exists (
  select 1 from pg_policies
  where schemaname='public' and tablename='ads' and cmd='INSERT'
), 'ads has no client INSERT policy');
select ok(not exists (
  select 1 from pg_constraint
  where conrelid='public.ads'::regclass and conname='ads_status_check'
), 'legacy status constraint is removed');
select ok(exists (
  select 1 from pg_constraint
  where conrelid='public.ads'::regclass and conname='ads_status_allowed'
    and pg_get_constraintdef(oid) like '%sold%'
), 'status constraint accepts sold');
select ok(position('source = ''native''' in pg_get_functiondef('public.auto_approve_pending_ads(integer)'::regprocedure))=0,
  'native ads are excluded from automatic approval');
select ok(not has_function_privilege('anon','public.auto_approve_pending_ads(integer)','EXECUTE'),
  'anon cannot call automatic moderation');
select ok(not has_function_privilege('authenticated','public.auto_approve_pending_ads(integer)','EXECUTE'),
  'authenticated cannot call automatic moderation');
select ok(has_function_privilege('service_role','public.auto_approve_pending_ads(integer)','EXECUTE'),
  'only service_role receives automatic moderation execution');

create temporary table _security_test_ids (
  native_id uuid,
  owner_divar_id uuid,
  managed_divar_id uuid
) on commit drop;
insert into _security_test_ids default values;

select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}',true);
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);

update _security_test_ids
set native_id=public.submit_ad(
  'آگهی آزمایشی داخلی','املاک','توافقی','مرودشت',
  'توضیحات آزمایشی معتبر برای آزمون امنیتی ثبت آگهی داخلی',
  'کاربر آزمایشی','09120000000','🏠','{}'::jsonb
);
select ok((
  select a.owner_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid
    and a.source='native' and a.source_sync_managed is false and a.status='pending'
  from public.ads a join _security_test_ids t on t.native_id=a.id
), 'validated submit_ad RPC still creates owner-linked pending native ads');

update _security_test_ids
set owner_divar_id=public.submit_divar_owner_ad(
  'آگهی آزمایشی دیوار','املاک','توافقی','مرودشت',
  'توضیحات آزمایشی معتبر برای آزمون ثبت لینک دیوار',
  'کاربر آزمایشی','09120000000','🏠','{}'::jsonb,
  'https://divar.ir/v/testslug/OWNERTESTTOKEN12345',true
);
select ok((
  select a.source='divar' and a.source_sync_managed is false and a.status='pending'
  from public.ads a join _security_test_ids t on t.owner_divar_id=a.id
), 'owner-submitted Divar link remains non-managed and pending');

insert into public.ads(
  title,category,price,area,description,seller,phone,icon,status,details,
  source,source_sync_managed,external_id,source_url
)
values(
  'آگهی آزمایشی همگام‌سازی','املاک','توافقی','مرودشت',
  'توضیحات آزمایشی معتبر برای بررسی مسیر همگام‌سازی مورداعتماد',
  'آگهی‌دهنده دیوار',null,'🏠','pending','{"شهر منبع":"مرودشت"}'::jsonb,
  'divar',true,'SYNCTESTTOKEN12345',
  'https://divar.ir/v/testslug/SYNCTESTTOKEN12345'
)
returning id;

update _security_test_ids
set managed_divar_id=(
  select id from public.ads where external_id='SYNCTESTTOKEN12345'
);

select set_config('request.jwt.claims','{"role":"service_role"}',true);
select public.auto_approve_pending_ads(100);

select is((select a.status from public.ads a join _security_test_ids t on t.native_id=a.id),
  'pending','native submissions stay in manual review');
select is((select a.status from public.ads a join _security_test_ids t on t.owner_divar_id=a.id),
  'pending','owner-submitted Divar URLs stay in manual review');
select is((select a.status from public.ads a join _security_test_ids t on t.managed_divar_id=a.id),
  'approved','trusted Divar Marvdasht sync records can be auto-approved');

insert into public.ads(
  id,title,category,price,area,description,seller,phone,icon,status,details,owner_id,source
)
values(
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'آگهی آزمایشی فروخته‌شده','املاک','توافقی','مرودشت',
  'توضیحات آزمایشی برای تست وضعیت فروخته‌شده','مالک آزمایشی','09120000001','🏠',
  'approved','{}'::jsonb,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','native'
);

select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}',true);
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select ok(public.mark_own_ad_sold('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  'owner sold-status RPC returns true');
select is((select status from public.ads where id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  'sold','owner can mark their own approved ad as sold');

select ok((
  select bool_and(coalesce(proconfig @> array['search_path=""'],false))
  from pg_proc
  where oid in (
    'public.submit_ad(text,text,text,text,text,text,text,text)'::regprocedure,
    'public.submit_ad(text,text,text,text,text,text,text,text,jsonb)'::regprocedure,
    'public.submit_divar_owner_ad(text,text,text,text,text,text,text,text,jsonb,text,boolean)'::regprocedure,
    'public.mark_own_ad_sold(uuid)'::regprocedure,
    'public.auto_approve_pending_ads(integer)'::regprocedure
  )
), 'security-definer RPCs use an empty search_path');

select * from finish();
rollback;
