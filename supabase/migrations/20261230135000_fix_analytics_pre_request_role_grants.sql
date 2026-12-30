-- PostgREST runs db_pre_request with the JWT's effective database role.
-- The hook is path-scoped internally, so grant execution to every API role that
-- can reach PostgREST, including service_role used by trusted Edge Functions.
grant execute on function public.analytics_ip_rate_limit_pre_request()
  to anon, authenticated, service_role;