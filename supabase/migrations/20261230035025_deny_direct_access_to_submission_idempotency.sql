create policy ad_submission_idempotency_deny_direct_access
on private.ad_submission_idempotency
for all
to anon, authenticated
using (false)
with check (false);
