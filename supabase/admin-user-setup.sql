-- ابتدا در Supabase → Authentication → Users یک کاربر با ایمیل خودتان بسازید.
-- ADMIN_EMAIL_HERE را با همان ایمیل جایگزین و این دستور را در SQL Editor اجرا کنید.
update auth.users set raw_app_meta_data=coalesce(raw_app_meta_data,'{}'::jsonb)||jsonb_build_object('role','admin') where lower(email)=lower('ADMIN_EMAIL_HERE');
-- نتیجه باید دقیقاً یک ردیف به‌روزرسانی‌شده باشد.