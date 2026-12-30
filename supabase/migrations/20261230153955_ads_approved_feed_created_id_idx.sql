-- Match the public approved-feed ordering exactly, including the stable id tie-breaker.
-- This avoids a separate incremental sort for paginated feed requests.
create index if not exists ads_approved_feed_created_id_idx
  on public.ads (created_at desc, id desc)
  where status = 'approved';
