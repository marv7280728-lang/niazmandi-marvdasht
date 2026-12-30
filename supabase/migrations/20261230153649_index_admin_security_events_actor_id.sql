-- Cover the actor_id foreign key on the private admin security audit table.
-- This improves joins and avoids scans when an auth user is deleted (ON DELETE SET NULL).
create index if not exists admin_security_events_actor_id_idx
  on private.admin_security_events (actor_id);
