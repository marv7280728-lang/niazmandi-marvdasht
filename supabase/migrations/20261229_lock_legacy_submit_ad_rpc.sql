-- Restrict legacy unguarded submission overloads.
-- The public app now uses submit_ad_guarded; its SECURITY DEFINER owner can call the private core RPC.
revoke execute on function public.submit_ad(
  text, text, text, text, text, text, text, text, jsonb
) from public, anon, authenticated;

revoke execute on function public.submit_ad(
  text, text, text, text, text, text, text, text
) from public, anon, authenticated;

notify pgrst, 'reload schema';
