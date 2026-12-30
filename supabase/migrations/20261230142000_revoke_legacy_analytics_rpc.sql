-- Retire the legacy analytics RPC. The current client exclusively uses track_analytics_event_v2.
-- Keep the function definition for rollback/history, but remove API execution rights.
revoke execute on function public.track_analytics_event(text, uuid, uuid) from public, anon, authenticated;
