-- Add a covering index for the ad_id foreign key.
-- This supports joins and avoids scans when an ad is deleted (ON DELETE CASCADE).
create index if not exists ad_submission_idempotency_ad_id_idx
  on private.ad_submission_idempotency (ad_id);
