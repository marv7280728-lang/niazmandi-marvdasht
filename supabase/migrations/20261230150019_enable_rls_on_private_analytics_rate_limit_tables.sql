-- Defense in depth: keep internal analytics rate-limit tables inaccessible to API roles.
-- No client-facing policies are created. SECURITY DEFINER functions owned by postgres
-- continue to operate because FORCE ROW LEVEL SECURITY remains disabled.
ALTER TABLE private.analytics_ip_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.analytics_rate_limit_secret ENABLE ROW LEVEL SECURITY;
