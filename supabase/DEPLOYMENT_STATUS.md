# وضعیت زیرساخت و ممیزی — ۳۰ دسامبر ۲۰۲۶

## محیط زنده
- GitHub Pages و مخزن اصلی روی شاخه `main`.
- Supabase: `ACTIVE_HEALTHY`, PostgreSQL 17.12.0.012, region `eu-west-1`.
- ۹ جدول عمومی برنامه و ۲ جدول خصوصی rate-limit؛ RLS روی هر ۱۱ جدول فعال است.
- Edge Functions فعال: `divar-marvdasht-sync` و `webpush`.
- Storage bucket عمومی `ad-images`: سقف 5 MiB، MIMEهای JPG/PNG/WEBP.
- هشدار عملکردی مهمی در آخرین بررسی گزارش نشد.

## مدیریت تصاویر آگهی توسط مالک — ۳۰ دسامبر ۲۰۲۶
- امکان حذف تصویر فعلی از فرم ویرایش اضافه شد؛ انتخاب حذف فقط در رابط موقت است و با «ذخیره و ارسال برای بررسی» اعمال می‌شود.
- مهاجرت `20261230051921_owner_ad_image_removal.sql` روی دیتابیس زنده اعمال شد. سیاست Storage فقط به نقش `authenticated` اجازه حذف از bucket `ad-images` می‌دهد، آن هم وقتی پوشه اول مسیر تصویر شناسه آگهی و مالک آگهی با `auth.uid()` برابر باشد.
- هنگام ذخیره، مجموعه مسیرهای تصاویر با RPC موجود `attach_ad_images` به‌روزرسانی می‌شود و سپس فایل‌های حذف‌شده فقط از طریق Storage API پاک می‌شوند؛ هیچ حذف مستقیمی از `storage.objects` انجام نمی‌شود.
- آزمون مرورگر اکنون حذف تصویر از پیش‌نمایش، به‌روزرسانی آرایه مسیرها و درخواست پاک‌سازی Storage را بررسی می‌کند.

## اصلاحات ممیزی و ضداسپم
- اصلاح الگوی پسوند تصویر در `can_upload_ad_image` و `attach_ad_images`.
- مهاجرت اصلاح مسیر تصویر و همگام‌سازی آیکون: `supabase/migrations/20261229_audit_image_upload_and_category_icon_fix.sql`.
- نگه‌داشتن `search_path = ''` برای توابع امنیتی.
- همگام‌سازی آیکون با دسته‌بندی در `edit_own_ad`.
- حذف رابط بومی استخراج/ثبت شماره دیوار پس از ورود یا فشردن «نمایش شماره» از APK.
- محدودسازی سمت دیتابیس برای ثبت آگهی: هر حساب ۴ آگهی/۱۰ دقیقه و ۱۵ آگهی/۲۴ ساعت؛ هر IP ۸ آگهی/۱۰ دقیقه و ۳۰ آگهی/۲۴ ساعت.
- دسترسی anon/authenticated به دو overload قدیمی و بدون honeypot تابع `submit_ad` لغو شد؛ مسیر عمومی فقط RPC محافظت‌شده `submit_ad_guarded` است.
- honeypot مخفی و حداقل زمان تکمیل فرم ۲ ثانیه؛ frontend به RPC جدید `submit_ad_guarded` متصل شد.
- کلیدهای IP به‌صورت hash salted ذخیره می‌شوند؛ IP خام در جدول ثبت نمی‌شود. جدول شمارنده در schema خصوصی با RLS فعال و بدون دسترسی نقش‌های anon/authenticated نگهداری می‌شود.
- مهاجرت اعمال‌شده روی دیتابیس زنده: `supabase/migrations/20261229_free_ad_submission_antispam.sql`.
- مهاجرت قفل‌کردن RPCهای قدیمی: `supabase/migrations/20261229_lock_legacy_submit_ad_rpc.sql`؛ دسترسی anon/authenticated به دو overload قدیمی `submit_ad` لغو شده است.
- فایل‌های راستی‌آزمایی: `verify_audit_alignment.sql` و `verify_antispam.sql`.
- تنظیمات Supabase CLI برای Edge Functions در `supabase/config.toml` اضافه شد؛ verify_jwt برای sync روشن و برای Web Push خاموش است (توکن/secret داخل تابع بررسی می‌شود).

## آزمون‌های نهایی این مرحله
- بررسی JavaScript، snapshot، ACLهای ضداسپم و تست مستقیم REST API زنده Supabase موفق: run [52526753248](https://github.com/marv7280728-lang/niazmandi-marvdasht/actions/runs/52526753248).
- تست API ثابت کرد honeypot و ارسال سریع رد می‌شوند و RPC قدیمی `submit_ad` برای نقش anon قابل فراخوانی نیست.
- انتشار GitHub Pages موفق: run [52526750650](https://github.com/marv7280728-lang/niazmandi-marvdasht/actions/runs/52526750650).
- آزمون مرورگر زنده (سایت، جست‌وجو، فرم، موبایل، پنل ورود و ناوبری) موفق: run [52524140579](https://github.com/marv7280728-lang/niazmandi-marvdasht/actions/runs/52524140579).
- تست‌های API و SQL فقط درخواست‌های ردشونده/تراکنش‌های rollback اجرا کردند؛ آگهی واقعی ایجاد یا حذف نشد.
- APK بازسازی نشد، چون این مرحله فقط کد وب/دیتابیس/تنظیمات CLI را تغییر داد و فایل بومی Android دست‌نخورده ماند؛ APK موجود محتوای سایت را از URL زنده دریافت می‌کند.

## سیاست اطلاعات تماس دیوار
- همگام‌ساز فقط پاسخ عمومی آگهی را می‌خواند.
- شماره فقط وقتی پذیرفته می‌شود که در همان پاسخ عمومی به‌صورت ردیف تماس قابل مشاهده باشد.
- مسیرهای احراز هویت‌شده، شماره‌های مخفی و اقدام جداگانه برای آشکارسازی شماره نباید استخراج یا نمایش داده شوند.
- شماره‌ای که خود صاحب آگهی در فرم مستقل وارد می‌کند، با رضایت صریح خودش مدیریت می‌شود.

## Snapshot و راه‌اندازی تازه
- snapshot ساختار از دیتابیس زنده تولید شد: `supabase/bootstrap/000_live_app_schema.sql`. راهنمای اختلاف ledger در `supabase/bootstrap/migration-ledger-audit.md` ثبت شده است.
- محتوا: ۱۱ جدول، ۵۸ قید، ۱۹ ایندکس غیرقیدی، ۲۳ تابع، ۱۰ سیاست RLS، ۳ trigger و تنظیمات bucket.
- snapshot شامل داده آگهی/کاربر/پیام، فایل‌های Storage، Vault secrets، Auth settings یا GitHub secrets نیست.
- راهنمای پیش‌نیازها و نصب در `supabase/bootstrap/README.md`.
- فقط روی پروژه Supabase تازه اجرا شود؛ روی دیتابیس زنده اجرا نکنید.
- snapshot یک schema baseline است؛ هنوز migration ledger پروژه تازه با پوشه migrations فعلی هم‌تراز نشده و اجرای `supabase db push` روی پروژه تازه بدون مرحله تطبیق migration مجاز/آماده نیست.

## تطبیق تاریخچه مهاجرت
- ledger زنده: ۲۴ رکورد migration.
- پوشه مخزن: ۲۳ فایل SQL migration.
- نام‌ها و نسخه‌ها کاملاً یک‌به‌یک نیستند؛ برخی تغییرات از SQL Editor ثبت شده و چند فایل مخزن در ledger با همان نام وجود ندارند.
- روی دیتابیس زنده، `supabase/schema.sql` یا کل پوشه migrations را دوباره اجرا نکنید.
- `supabase/schema.sql` قدیمی است و به‌تنهایی schema فعلی را نمی‌سازد.

## آخرین نتیجه Database Advisor
- ۲۰ تابع `SECURITY DEFINER` در schemaهای برنامه بررسی شدند؛ هیچ‌کدام `search_path` خالی را از دست نداده‌اند.
- پس از بستن دو overload قدیمی `submit_ad`، فقط دو هشدار anon باقی مانده: `submit_ad_guarded` برای ثبت عمومی کنترل‌شده و `track_analytics_event` برای ثبت رویداد عمومی.
- ۱۳ هشدار برای RPCهای `SECURITY DEFINER` قابل فراخوانی توسط کاربران واردشده باقی است؛ این‌ها برای عملیات حساب، پیام‌رسان، گزارش و پنل مدیریت لازم‌اند و باید کنترل مالکیت/نقش داخل تابع حفظ شود.
- ۷ پیام INFO درباره RLS فعال بدون policy مربوط به جدول‌های خصوصی یا server-only است؛ چون policy وجود ندارد، دسترسی ردیفی به‌صورت پیش‌فرض deny است و نقش‌های anon/authenticated روی جدول‌های private هیچ grant ندارند.
- ۶ ایندکس در آمار فعلی unused گزارش شده‌اند؛ فعلاً حذف نشدند تا با ترافیک واقعی و query plan تصمیم گرفته شود.
- هشدار Leaked Password Protection همچنان باقی است و باید از Supabase Dashboard فعال شود.

## محدودیت‌ها و اقدام دستی
- Leaked Password Protection در Supabase Auth خاموش است؛ باید در Dashboard → Authentication → Settings فعال شود. ابزار فعلی امکان تغییر مستقیم این گزینه را ندارد.
- CAPTCHA و تأیید پیامکی هنوز فعال نیستند؛ ضداسپم فعلی از rate limit دیتابیس و honeypot استفاده می‌کند.
- در ویرایش آگهی، تصاویر موجود حفظ و عکس جدید اضافه می‌شود؛ حذف و جابه‌جایی تصاویر قبلی هنوز در UI فعال نیست.
- APK اعلان بومی پس‌زمینه ندارد؛ Web Push فقط برای مرورگر و PWA است.
- تحویل واقعی پیام و Push هنوز با دو حساب واقعی آزمایش نشده است.
- سه فایل تصویر بدون ارجاع به آگهی قبلاً شناسایی شدند؛ بدون اجازه حذف نشده‌اند.

## اصول امنیتی
- هیچ کلید `service_role` یا secret نباید در کد مرورگر یا مخزن قرار گیرد.
- توابع `SECURITY DEFINER` بررسی‌شده `search_path` خالی دارند، به‌جز توابع trigger عادی که `SECURITY INVOKER` هستند و `search_path=public, pg_temp` دارند.
- هشدارهای linter درباره قابل‌اجرا بودن چند RPC از نقش‌های anon/authenticated به‌تنهایی اثبات آسیب‌پذیری نیستند؛ این RPCها برای عملیات کنترل‌شده لازم‌اند و نباید بدون بررسی منطقشان revoke شوند.
