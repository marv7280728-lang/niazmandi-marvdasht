-- Keep the PostgREST IP rate-limit hook out of the public RPC surface.
-- db-extra-search-path schemas are available to database hooks but do not get
-- REST endpoints. The private schema remains unexposed to API clients.

alter function public.analytics_ip_rate_limit_pre_request()
  set schema private;

grant usage on schema private to anon;
revoke all on function private.analytics_ip_rate_limit_pre_request() from public;
grant execute on function private.analytics_ip_rate_limit_pre_request()
  to authenticator, anon, authenticated, service_role;

alter role authenticator
  set pgrst.db_extra_search_path = 'public, private';

alter role authenticator
  set pgrst.db_pre_request = 'private.analytics_ip_rate_limit_pre_request';

notify pgrst, 'reload config';
