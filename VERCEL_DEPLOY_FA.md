# راه‌اندازی بلو هوم استور روی Vercel و Prisma Postgres

این نسخه پروژه از PostgreSQL استفاده می‌کند؛ دیتابیس SQLite قبلی دیگر توسط برنامه خوانده نمی‌شود.

## ۱) اتصال دیتابیس

1. در Vercel پروژهٔ متصل به مخزن فروشگاه بلو هوم را باز کن.
2. از بخش Storage / Marketplace Integrations دیتابیس Prisma Postgres را به همین پروژه وصل کن.
3. هنگام اتصال، محیط Production را فعال کن؛ اگر Preview Deployment هم لازم داری، Preview را هم انتخاب کن.
4. در Settings → Environment Variables بررسی کن متغیرهای `DATABASE_URL` و `DATABASE_URL_POOLED` برای محیط Production ساخته شده باشند. اتصال فعلی Marketplace آدرس مستقیم را در `DATABASE_URL` و آدرس pool را در `DATABASE_URL_POOLED` قرار می‌دهد.

در این نسخه، `DATABASE_URL` برای اجرای migration و `DATABASE_URL_POOLED` برای درخواست‌های سایت استفاده می‌شود. اگر دیتابیس قدیمی است و متغیر pooled را ندارد، آدرس pooled را از Prisma Console دریافت کن و با همین نام به Environment Variables اضافه کن؛ برنامه در نبود آن موقتاً به `DATABASE_URL` برمی‌گردد.

## ۲) متغیرهای ضروری

در Settings → Environment Variables این موارد را در Production ثبت کن:

| نام | مقدار |
|---|---|
| `ADMIN_PHONE` | شماره مدیر با قالب `09xxxxxxxxx` |
| `ADMIN_PASSWORD` | رمز یکتا و قوی با حداقل ۱۲ نویسه |
| `COOKIE_SECURE` | `true` |
| `NEXT_PUBLIC_APP_URL` | آدرس نهایی سایت، مثل `https://your-domain.ir` |
| `SEED_DEMO_CUSTOMER` | `false` |

مقادیر واقعی را داخل GitHub یا فایل‌های پروژه قرار نده.

## ۳) تنظیم Build در Vercel

در Settings → Build and Development Settings:

- Framework Preset: `Next.js`
- Root Directory: ریشه مخزن (`.`)
- Build Command: `bun run build`
- Output Directory: خالی / مقدار پیش‌فرض Next.js

اسکریپت build خودش این مراحل را انجام می‌دهد:

1. ساخت Prisma Client
2. اعمال migrationهای PostgreSQL با `prisma migrate deploy`
3. اجرای `next build`
4. آماده‌سازی خروجی standalone

هیچ دستور مخرب `db push --accept-data-loss` اجرا نمی‌شود و seed نیز خودکار در هر deploy تکرار نمی‌شود.

## ۴) Deploy اولیه

پس از ثبت متغیرها و اتصال دیتابیس، یک Redeploy انجام بده. در Build Logs باید مرحله‌های `Generate Prisma Client`، `Apply PostgreSQL migrations` و `Build Next.js application` را ببینی.

## ۵) ساخت حساب مدیر و اطلاعات اولیه فروشگاه

Migration فقط جدول‌ها را می‌سازد؛ برای ساخت حساب مدیر، دسته‌بندی‌ها، برندها و ۸۰ راهنمای خرید باید seed را یک‌بار اجرا کنی.

در کامپیوتر خودت، داخل پوشه پروژه:

```bash
vercel link
vercel env pull .env --environment=production
bun install
bun run db:seed
```

با `--environment=production` مطمئن می‌شوی seed به متغیرهای محیط Production وصل است، نه دیتابیس Development. فایل `.env` شامل اطلاعات اتصال و رمز مدیر است؛ آن را به GitHub ارسال نکن. اگر از قبل `.env` داری، قبل از pull از آن نسخه پشتیبان بگیر.

سپس وارد این مسیر شو:

```text
https://آدرس-سایت/admin/login
```

با شماره و رمزی که در Vercel ثبت کردی وارد شو. در اولین ورود، پنل از تو می‌خواهد رمز مدیر را تغییر بدهی.

## نکته مهم درباره اطلاعات SQLite قبلی

فایل دیتابیس SQLite قبلی در بسته جدید قرار نگرفته است تا اطلاعات کاربران و نشست‌های قبلی به‌اشتباه داخل مخزن GitHub یا استقرار عمومی قرار نگیرد. اسکریپت‌های seed محتوای اولیه کاتالوگ و راهنماها را دوباره در PostgreSQL می‌سازند؛ اما حساب‌های کاربری و نشست‌های قدیمی از SQLite منتقل نمی‌شوند.
