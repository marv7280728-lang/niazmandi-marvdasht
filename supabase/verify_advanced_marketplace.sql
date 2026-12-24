-- پس از اجرای 20261224_advanced_marketplace.sql این فایل را اجرا کنید.
select
  to_regclass('public.ads') as ads_table,
  to_regclass('public.ad_reports') as ad_reports_table,
  to_regclass('public.ad_conversations') as ad_conversations_table,
  to_regclass('public.ad_messages') as ad_messages_table,
  (select count(*) from information_schema.columns
   where table_schema='public' and table_name='ads'
     and column_name in ('owner_id','details','image_paths')) as new_ads_columns,
  (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.proname in
   ('submit_ad','attach_ad_images','edit_own_ad','mark_own_ad_sold',
    'submit_ad_report','open_ad_conversation','send_ad_message',
    'mark_ad_messages_read','admin_resolve_ad_report')) as required_functions,
  (select count(*) from storage.buckets where id='ad-images') as image_bucket;
