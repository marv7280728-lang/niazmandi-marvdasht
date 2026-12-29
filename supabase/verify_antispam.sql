-- Read-only anti-spam verification. The rate-limit test runs in a transaction and rolls back.
begin;
set local request.headers = '{"cf-connecting-ip":"192.0.2.77"}';
do $test$
declare
  i integer;
  blocked boolean := false;
begin
  for i in 1..8 loop
    perform private.consume_ad_submission_rate_limit();
  end loop;
  begin
    perform private.consume_ad_submission_rate_limit();
  exception when sqlstate 'P0001' then
    if sqlerrm = 'AD_RATE_LIMITED' then blocked := true; else raise; end if;
  end;
  if not blocked then
    raise exception 'Rate-limit test failed: request 9 was not blocked.';
  end if;
end;
$test$;
rollback;

begin;
set local request.jwt.claim.sub = '11111111-2222-4333-8444-555555555555';
set local request.headers = '{}';
do $test$
declare
  i integer;
  blocked boolean := false;
begin
  for i in 1..4 loop
    perform private.consume_ad_submission_rate_limit();
  end loop;
  begin
    perform private.consume_ad_submission_rate_limit();
  exception when sqlstate 'P0001' then
    if sqlerrm = 'AD_RATE_LIMITED' then blocked := true; else raise; end if;
  end;
  if not blocked then
    raise exception 'Authenticated-account rate-limit test failed: request 5 was not blocked.';
  end if;
end;
$test$;
rollback;

begin;
do $test$
declare
  blocked boolean := false;
  i integer;
  test_key text := 'verify-daily:' || gen_random_uuid()::text;
begin
  for i in 1..2 loop
    perform private.bump_ad_submission_rate_limit(test_key, 86400, 2);
  end loop;
  begin
    perform private.bump_ad_submission_rate_limit(test_key, 86400, 2);
  exception when sqlstate 'P0001' then
    if sqlerrm = 'AD_RATE_LIMITED' then blocked := true; else raise; end if;
  end;
  if not blocked then
    raise exception 'Daily-window counter test failed.';
  end if;
end;
$test$;
rollback;

do $test$
declare
  honeypot_blocked boolean := false;
  timing_blocked boolean := false;
begin
  begin
    perform public.submit_ad_guarded(
      'Test title','سایر','توافقی','مرودشت','test','Tester','09123456789','📦','{}'::jsonb,
      'bot-filled-field',clock_timestamp()-interval '5 seconds'
    );
  exception when sqlstate 'P0001' then
    if sqlerrm = 'AD_SUBMISSION_REJECTED' then honeypot_blocked := true; else raise; end if;
  end;

  begin
    perform public.submit_ad_guarded(
      'Test title','سایر','توافقی','مرودشت','test','Tester','09123456789','📦','{}'::jsonb,
      '',clock_timestamp()
    );
  exception when sqlstate 'P0001' then
    if sqlerrm = 'AD_SUBMISSION_REJECTED' then timing_blocked := true; else raise; end if;
  end;

  if not honeypot_blocked or not timing_blocked then
    raise exception 'Honeypot or minimum-time test failed.';
  end if;
end;
$test$;

select
  to_regclass('private.ad_submission_rate_limits') is not null as rate_table_exists,
  to_regprocedure('private.consume_ad_submission_rate_limit()') is not null as limiter_exists,
  to_regprocedure('public.submit_ad_guarded(text,text,text,text,text,text,text,text,jsonb,text,timestamp with time zone)') is not null as guarded_rpc_exists,
  has_function_privilege('anon','public.submit_ad_guarded(text,text,text,text,text,text,text,text,jsonb,text,timestamp with time zone)','EXECUTE') as anon_can_submit,
  has_function_privilege('authenticated','public.submit_ad_guarded(text,text,text,text,text,text,text,text,jsonb,text,timestamp with time zone)','EXECUTE') as auth_can_submit,
  has_function_privilege('anon','public.submit_ad(text,text,text,text,text,text,text,text,jsonb)','EXECUTE') as anon_can_call_legacy_submit_jsonb,
  has_function_privilege('authenticated','public.submit_ad(text,text,text,text,text,text,text,text,jsonb)','EXECUTE') as auth_can_call_legacy_submit_jsonb,
  has_function_privilege('anon','public.submit_ad(text,text,text,text,text,text,text,text)','EXECUTE') as anon_can_call_legacy_submit_legacy,
  has_function_privilege('authenticated','public.submit_ad(text,text,text,text,text,text,text,text)','EXECUTE') as auth_can_call_legacy_submit_legacy,
  (select relrowsecurity from pg_class where oid='private.ad_submission_rate_limits'::regclass) as rate_table_rls,
  has_table_privilege('anon','private.ad_submission_rate_limits','SELECT') as anon_can_read_rate_table,
  has_table_privilege('authenticated','private.ad_submission_rate_limits','SELECT') as auth_can_read_rate_table;

do $test$
begin
  if has_function_privilege('anon','public.submit_ad(text,text,text,text,text,text,text,text,jsonb)','EXECUTE')
    or has_function_privilege('authenticated','public.submit_ad(text,text,text,text,text,text,text,text,jsonb)','EXECUTE')
    or has_function_privilege('anon','public.submit_ad(text,text,text,text,text,text,text,text)','EXECUTE')
    or has_function_privilege('authenticated','public.submit_ad(text,text,text,text,text,text,text,text)','EXECUTE') then
    raise exception 'Legacy unguarded submit_ad RPC is still executable by client roles.';
  end if;
  if not has_function_privilege('anon','public.submit_ad_guarded(text,text,text,text,text,text,text,text,jsonb,text,timestamptz)','EXECUTE')
    or not has_function_privilege('authenticated','public.submit_ad_guarded(text,text,text,text,text,text,text,text,jsonb,text,timestamptz)','EXECUTE') then
    raise exception 'Guarded submit RPC grants are missing.';
  end if;
  if has_table_privilege('anon','private.ad_submission_rate_limits','SELECT')
    or has_table_privilege('authenticated','private.ad_submission_rate_limits','SELECT')
    or has_table_privilege('anon','private.ad_submission_rate_limits','INSERT')
    or has_table_privilege('authenticated','private.ad_submission_rate_limits','INSERT') then
    raise exception 'Client roles must not access private rate-limit storage.';
  end if;
  if not (select relrowsecurity from pg_class where oid='private.ad_submission_rate_limits'::regclass) then
    raise exception 'RLS must remain enabled on private rate-limit storage.';
  end if;
end;
$test$;
