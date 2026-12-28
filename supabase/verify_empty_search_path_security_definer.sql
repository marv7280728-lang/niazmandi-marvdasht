-- Returns no rows when every public SECURITY DEFINER function has an empty search_path.
SELECT
  p.proname,
  pg_get_function_identity_arguments(p.oid) AS arguments,
  p.proconfig AS function_settings
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.prosecdef
  AND NOT COALESCE(p.proconfig @> ARRAY['search_path=""'], false)
ORDER BY p.proname, arguments;
