# تطبیق migration ledger زنده با فایل‌های مخزن

تاریخ بررسی: ۲۹ دسامبر ۲۰۲۶  
پروژه Supabase: `mtelrdfxpwokijvbijot`

## خلاصه
- Migration ledger زنده: ۲۴ رکورد
- فایل‌های `supabase/migrations/*.sql` در مخزن: ۲۳ فایل
- نام/نسخه‌ها کاملاً یک‌به‌یک نیستند؛ این اختلاف به‌تنهایی اثبات نمی‌کند کدام SQL اجرا نشده است. بعضی تغییرات از SQL Editor اجرا شده یا با نام متفاوت ثبت شده‌اند.

## فایل‌های مخزن که نام دقیق متناظر در ledger ندارند
- `free_accounts`
- `marketplace_upgrade`
- `advanced_marketplace`
- `external_listing_support`
- `fix_image_path_regex`
- `live_analytics`
- `security_hardening_and_sold_status`

دو مورد آخر احتمالاً با رکوردهای متفاوت‌نام در ledger مرتبط‌اند:
- فایل `live_analytics` در برابر رکورد `live_admin_analytics`
- فایل `security_hardening_and_sold_status` در برابر رکورد `security_hardening_and_sold_status_20261228`

این تطبیق احتمالی است و نباید بدون مقایسه SQLها به‌عنوان یکسانی قطعی تلقی شود.

## رکوردهای ledger که فایل هم‌نام در پوشه migrations ندارند
- `allow_external_ads_without_public_phone`
- `add_full_ads_source_external_id_unique_constraint`
- `grant_divar_sync_ads_permissions`
- `grant_service_role_update_ads_for_divar_parser_refresh`
- `live_admin_analytics`
- `security_hardening_and_sold_status_20261228`
- `rls_policy_performance_hardening_20261228`

## رکوردهای تکراری
رکورد `ad_publication_timestamps` دو بار با versionهای متفاوت ثبت شده است:
- `20261228141033`
- `20261228141037`

## تصمیم عملی
- فایل‌های قدیمی را از دیتابیس زنده دوباره اجرا نکنید.
- snapshot `../bootstrap/000_live_app_schema.sql` مرجع ساختار فعلی در تاریخ تولید است.
- برای نصب تازه، snapshot را روی پروژه تازه اجرا کنید؛ سپس migration baseline و ledger آن پروژه را جداگانه و با Supabase CLI هم‌تراز کنید.
- تا پیش از آن، اجرای کورکورانه `supabase db push` روی پروژه تازه توصیه نمی‌شود.
- هیچ‌یک از این اختلاف‌ها با حذف یا تغییر تاریخچه migration زنده «اصلاح» نشده‌اند.

## مهاجرت‌های افزوده‌شده پس از این تطبیق
- `20261229_free_ad_submission_antispam.sql` — ثبت در ledger با نام `free_ad_submission_antispam`.
- `20261229_lock_legacy_submit_ad_rpc.sql` — ثبت در ledger با نام `lock_legacy_submit_ad_rpc`.
