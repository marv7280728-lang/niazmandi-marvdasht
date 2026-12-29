# بسته راه‌اندازی تازه Supabase — نیازمندی‌های مرودشت

**نسخه snapshot:** 2026-12-29  
**منبع:** ساختار زنده پروژه Supabase با شناسه `mtelrdfxpwokijvbijot`، PostgreSQL 17.12  
**نوع بسته:** فقط ساختار (schema-only)، بدون داده کاربران و آگهی‌ها

## فایل اصلی

- `000_live_app_schema.sql` — snapshot ساختار فعلی برنامه و تنظیمات Storage مربوط به آگهی‌ها.
- `../verify_audit_alignment.sql` — بررسی اصلاح مسیر تصویر، آیکون دسته‌بندی و `search_path`.
- `../verify_antispam.sql` — آزمون محدودسازی ثبت آگهی، honeypot و دسترسی‌های خصوصی.
- `../DEPLOYMENT_STATUS.md` — وضعیت سرویس زنده و محدودیت‌های عملیاتی.
- `migration-ledger-audit.md` — اختلاف دقیق ledger زنده با فایل‌های migration مخزن.

## هشدار مهم

این بسته را **فقط روی یک پروژه Supabase تازه و خالی** اجرا کن. آن را روی پروژه زنده فعلی اجرا نکن؛ پروژه زنده همین حالا این ساختار را دارد و اجرای دوباره می‌تواند با اشیای موجود تداخل ایجاد کند.

این snapshot از کاتالوگ دیتابیس زنده تولید و به‌صورت ایستا در CI بررسی شده است؛ هنوز روی یک پروژه Supabase جداگانه و خالی اجرا نشده، چون ساخت پروژه آزمایشی می‌تواند به سهمیه یا هزینه سرویس وابسته باشد. پیش از استفاده عملی در پروژه تازه، ابتدا روی یک پروژه آزمایشی رایگان و جداگانه اعتبارسنجی شود.

این snapshot جایگزین کامل یک backup فیزیکی یا انتقال کامل پروژه نیست. عمداً این موارد را شامل نمی‌شود:
- ردیف‌های `auth.users`، هویت‌ها و نشست‌ها
- آگهی‌ها، پیام‌ها، گزارش‌ها، آمار و سایر داده‌های کاربران
- فایل‌های واقعی Storage؛ فقط تنظیمات bucket و سیاست‌های دسترسی ثبت شده‌اند
- مقادیر Vault، کلیدهای VAPID، webhook secret و کلیدهای API
- تنظیمات Dashboard مربوط به Auth، ایمیل، URLهای مجاز، CAPTCHA، محدودیت‌های ورود و تنظیمات پروژه
- سورس Edge Functions و Secretهای GitHub Actions (سورس توابع در `supabase/functions/` و workflowها در `.github/workflows/` هستند)

## پیش‌نیازهای پروژه مقصد

1. یک پروژه Supabase تازه بساز.
2. مطمئن شو schemaهای مدیریت‌شده `auth` و `storage`، نقش‌های `anon`, `authenticated`, `service_role` و توابع پایه Supabase آماده‌اند.
3. PostgreSQL 17 یا بالاتر و افزونه‌های در دسترس `pg_net` و `supabase_vault` لازم‌اند.
4. از داشبورد مقصد، SQL Editor را باز کن و کل فایل `000_live_app_schema.sql` را یک‌بار اجرا کن.
5. سپس `../verify_audit_alignment.sql` و `../verify_antispam.sql` را اجرا کن و نتیجه بدون exception را بررسی کن.

## اجزای داخل snapshot

ساختار زنده در زمان تولید snapshot شامل این موارد بود:
- ۱۱ جدول برنامه در schemaهای `public` و `private`
- ۵۸ قید (کلید اصلی، یکتا، خارجی و check)
- ۱۹ ایندکس غیر وابسته به قید
- ۲۳ تابع برنامه
- ۱۰ سیاست RLS برای داده‌های برنامه و Storage
- ۳ trigger برنامه
- RLS فعال روی هر ۱۱ جدول برنامه
- bucket عمومی `ad-images` با سقف ۵ MiB و MIMEهای JPG/PNG/WEBP

Snapshot شامل ساختار محدودکننده rate-limit در schema غیرقابل‌دسترسی از Data API نیز هست. مقدار pepper هنگام نصب تازه به‌صورت تصادفی جدید تولید می‌شود؛ مقدار زنده و رکوردهای rate-limit از پروژه فعلی صادر نشده‌اند.

## پس از ساخت schema

### Edge Functions
سورس این دو تابع در مخزن موجود است:
- `supabase/functions/divar-marvdasht-sync/index.ts`
- `supabase/functions/webpush/index.ts`

پس از نصب Supabase CLI و اتصال آن به پروژه مقصد، تنظیمات `supabase/config.toml` را استفاده کن:
```bash
supabase link --project-ref <NEW_PROJECT_REF>
supabase functions deploy divar-marvdasht-sync
supabase functions deploy webpush
```
تابع همگام‌سازی دیوار با `verify_jwt=true` و تابع Web Push با `verify_jwt=false` deploy می‌شوند؛ Web Push خودش JWT کاربران را در مسیر subscribe/unsubscribe بررسی می‌کند و درخواست webhook را با secret محرمانه کنترل می‌کند. محیط اجرای Supabase مقادیر استاندارد `SUPABASE_URL` و `SUPABASE_SERVICE_ROLE_KEY` را در اختیار Edge Function قرار می‌دهد؛ هیچ‌کدام نباید در فایل‌های عمومی قرار بگیرند.

### Vault و Web Push
در Vault پروژه مقصد باید secret با نام `marvdasht_webpush_config` ایجاد و با مقادیر مخصوص همان پروژه تنظیم شود. ساختار JSON مورد انتظار شامل این کلیدهاست:
- `vapid_public`
- `vapid_private`
- `webhook_secret`
- `subject`
- `site_url`
- `project_url`
- `publishable_key`

مقادیر را در مخزن عمومی یا چت قرار نده. کلید خصوصی VAPID و webhook secret فقط در Vault بمانند.

### GitHub Actions
برای workflowهای همگام‌سازی و مدیریت خودکار، Secretهای لازم در مخزن GitHub مقصد باید جداگانه تنظیم شوند. نام‌های استفاده‌شده در workflowهای فعلی:
- `SUPABASE_SERVICE_ROLE_KEY`
- `GH_TOKEN` (در watchdog)

مقدار این کلیدها نباید در فایل‌های repo یا خروجی build قرار گیرد.

### تنظیمات Auth
تنظیمات Dashboard به‌صورت خودکار از این SQL منتقل نمی‌شوند. از جمله:
- Site URL و Redirect URLs
- سیاست گذرواژه و تأیید ایمیل
- فعال‌سازی Leaked Password Protection
- تنظیمات CAPTCHA/ضدربات و محدودیت ورود

برای پروژه فعلی، Leaked Password Protection هنوز نیازمند فعال‌سازی دستی در Dashboard است.

## وضعیت مهاجرت‌ها و روش ادامه توسعه

تاریخچه migration زنده و نام فایل‌های SQL مخزن کاملاً یک‌به‌یک نیست:
- ۲۴ رکورد در ledger زنده ثبت شده است.
- ۲۳ فایل migration در مخزن وجود دارد.
- برخی تغییرات از SQL Editor اعمال شده و با نام/نسخه متفاوت در ledger ثبت شده‌اند؛ چند فایل قدیمی مخزن نیز در ledger فعلی با همان نام ثبت نشده‌اند.

به همین دلیل این snapshot فعلاً **مرجع ساختار زنده و بسته راه‌اندازی مستقل** است، نه مجوز اجرای کورکورانه کل پوشه `supabase/migrations/`. پیش از استفاده از `supabase db push` روی پروژه تازه، باید یک migration baseline اختصاصی ساخته و ledger آن پروژه با روش Supabase CLI هم‌تراز شود. این کار هنوز در این بسته انجام نشده است.

## روش backup داده‌های زنده

این فایل از داده‌های کاربران خروجی نمی‌گیرد و به‌تنهایی backup آگهی‌ها یا فایل‌ها نیست. برای backup کامل، از قابلیت backup/restore خود Supabase یا dump رمزگذاری‌شده PostgreSQL و انتقال امن Storage استفاده کن. هرگز dump حاوی شماره تماس، پیام خصوصی، داده Auth یا secret را در مخزن عمومی یا artifact عمومی GitHub قرار نده.
