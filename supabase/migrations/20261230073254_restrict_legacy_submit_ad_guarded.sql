-- Restrict the legacy SECURITY DEFINER ad-submission overload.
-- The live app uses the overload with an idempotency key.
-- Keep guest and authenticated access to the keyed overload unchanged.
revoke execute on function public.submit_ad_guarded(
  text, text, text, text, text, text, text, text, jsonb, text, timestamptz
) from public, anon, authenticated;

notify pgrst, 'reload schema';
