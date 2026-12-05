# BiX PROMPT

پلتفرم فارسی کشف و اشتراک‌گذاری پرامپت. React + TypeScript + Vite + Tailwind، میزبانی روی GitHub Pages.

## اجرا
```
npm install
npm run dev
npm run build
```

## انتشار
Settings ← Pages ← Source: **GitHub Actions**. با هر push روی `main` سایت منتشر می‌شود.
اگر نام مخزن عوض شد، مقدار `VITE_BASE` یا `base` در `vite.config.ts` را اصلاح کنید.

## امنیت
کلید `service_role` هرگز در مخزن یا کد مرورگر قرار نمی‌گیرد. فقط کلید `anon` (فایل `.env`، که commit نمی‌شود).

## حساب کاربری (Supabase)
۱. در Supabase یک پروژه‌ی رایگان بسازید. ۲. فایل `supabase/migrations/0001_profiles.sql` را در SQL Editor اجرا کنید.
۳. در GitHub: Settings ← Secrets and variables ← Actions ← **Variables**: مقدارهای `VITE_SUPABASE_URL` و `VITE_SUPABASE_ANON_KEY` (فقط کلید anon/publishable).
۴. در Supabase: Authentication ← URL Configuration: آدرس سایت (`https://<user>.github.io/BiX-PROMPT/`) را در Site URL و Redirect URLs بگذارید.
بدون این مقدارها، سایت کار می‌کند و بخش حساب کاربری پنهان می‌ماند.
