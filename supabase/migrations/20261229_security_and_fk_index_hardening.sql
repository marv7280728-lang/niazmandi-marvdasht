BEGIN;
CREATE INDEX IF NOT EXISTS idx_ads_contact_consent_by
  ON public.ads (contact_consent_by)
  WHERE contact_consent_by IS NOT NULL;

REVOKE ALL ON FUNCTION public.submit_divar_owner_ad(
  text, text, text, text, text, text, text, text, jsonb, text, boolean
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.submit_divar_owner_ad(
  text, text, text, text, text, text, text, text, jsonb, text, boolean
) TO authenticated;
COMMIT;