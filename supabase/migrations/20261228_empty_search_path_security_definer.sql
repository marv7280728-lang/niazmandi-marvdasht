-- Harden every existing public SECURITY DEFINER RPC that still used public, pg_temp.
-- All relation references in these function bodies are schema-qualified; pg_catalog
-- remains implicitly available for built-in functions with an empty search_path.
BEGIN;

ALTER FUNCTION public.admin_analytics(timestamptz, timestamptz, text) SET search_path = '';
ALTER FUNCTION public.admin_resolve_ad_report(uuid, text, text) SET search_path = '';
ALTER FUNCTION public.attach_ad_images(uuid, text[]) SET search_path = '';
ALTER FUNCTION public.can_upload_ad_image(text) SET search_path = '';
ALTER FUNCTION public.edit_own_ad(uuid, text, text, text, text, text, text, text, jsonb) SET search_path = '';
ALTER FUNCTION public.mark_ad_messages_read(uuid) SET search_path = '';
ALTER FUNCTION public.open_ad_conversation(uuid) SET search_path = '';
ALTER FUNCTION public.send_ad_message(uuid, text) SET search_path = '';
ALTER FUNCTION public.submit_ad_report(uuid, text, text) SET search_path = '';
ALTER FUNCTION public.track_analytics_event(text, uuid, uuid) SET search_path = '';

COMMIT;
