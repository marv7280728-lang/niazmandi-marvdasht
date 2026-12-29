-- Run after applying 20261229_audit_image_upload_and_category_icon_fix.sql.
-- This script is read-only and raises an error if critical invariants regress.
do $verify$
declare
  upload_def text := pg_get_functiondef('public.can_upload_ad_image(text)'::regprocedure);
  attach_def text := pg_get_functiondef('public.attach_ad_images(uuid,text[])'::regprocedure);
  edit_def text := lower(pg_get_functiondef('public.edit_own_ad(uuid,text,text,text,text,text,text,text,jsonb)'::regprocedure));
begin
  if position(chr(92) || chr(92) in upload_def) > 0
    or position(chr(92) || chr(92) in attach_def) > 0 then
    raise exception 'Image path regex contains a doubled backslash.';
  end if;

  if not ('12345678-1234-1234-1234-123456789abc/file.webp'
      ~ $re$^12345678-1234-1234-1234-123456789abc/[A-Za-z0-9_-]+\.(webp|jpg|jpeg|png)$re$) then
    raise exception 'Valid image path was rejected by the expected regex.';
  end if;

  if '12345678-1234-1234-1234-123456789abc/file.webp'
      ~ $re$^12345678-1234-1234-1234-123456789abc/[A-Za-z0-9_-]+\\.(webp|jpg|jpeg|png)$re$ then
    raise exception 'Broken doubled-escape image regex unexpectedly matched.';
  end if;

  if edit_def not like '%icon = case p_category%' then
    raise exception 'edit_own_ad does not synchronize icon with category.';
  end if;

  if not exists (
    select 1 from pg_proc
    where oid = 'public.can_upload_ad_image(text)'::regprocedure
      and proconfig @> array['search_path=""']
  ) or not exists (
    select 1 from pg_proc
    where oid = 'public.attach_ad_images(uuid,text[])'::regprocedure
      and proconfig @> array['search_path=""']
  ) or not exists (
    select 1 from pg_proc
    where oid = 'public.edit_own_ad(uuid,text,text,text,text,text,text,text,jsonb)'::regprocedure
      and proconfig @> array['search_path=""']
  ) then
    raise exception 'A SECURITY DEFINER function lost its empty search_path.';
  end if;

  if not has_function_privilege('authenticated','public.can_upload_ad_image(text)','EXECUTE')
    or not has_function_privilege('authenticated','public.attach_ad_images(uuid,text[])','EXECUTE')
    or not has_function_privilege('authenticated','public.edit_own_ad(uuid,text,text,text,text,text,text,text,jsonb)','EXECUTE') then
    raise exception 'Required authenticated function grants are missing.';
  end if;
end;
$verify$;
