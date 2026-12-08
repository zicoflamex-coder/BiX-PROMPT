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

## انتشار پرامپت با تصویر (مرحله ۴b)
۱. فایل `supabase/migrations/0002_prompts.sql` را (بعد از 0001) در SQL Editor اجرا کنید: جدول دسته‌ها و پرامپت‌ها، فضای ذخیره‌ی تصویر و نقش مدیر.
۲. برای مدیر شدن (حذف پست‌های دیگران)، در SQL Editor با نام کاربری خودتان اجرا کنید: `update public.profiles set role = 'admin' where username = 'نام-کاربری-شما';`
۳. تصویرها قبل از آپلود در مرورگر به WebP با حداکثر ۱۶۰۰ پیکسل فشرده می‌شوند. سقف انتشار: ۳۰ پست در ۲۴ ساعت برای هر کاربر.

## گزارش و مدیریت (مرحله ۴c-۱)
فایل `supabase/migrations/0003_reports.sql` را (بعد از 0002) اجرا کنید. کاربران واردشده می‌توانند هر پست را گزارش کنند (هر کاربر برای هر پست یک بار، حداکثر ۲۰ گزارش در روز). مدیر در `/admin` گزارش‌ها را می‌بیند و می‌تواند پست را حذف یا گزارش را ببندد.

## لایک و ذخیره (مرحله ۴c-۲)
فایل `supabase/migrations/0004_likes_saves.sql` را (بعد از 0003) اجرا کنید. شمارنده‌ی لایک عمومی است ولی اینکه چه کسی چه پستی را پسندیده یا ذخیره کرده فقط برای خود کاربر دیده می‌شود. ذخیره‌شده‌ها در «حساب من» ← تب «ذخیره‌شده‌ها». در کاوش گزینه‌ی «محبوب‌ترین» اضافه شد.

## عکس پروفایل (مرحله ۴d-۱)
فایل `supabase/migrations/0005_avatars.sql` را (بعد از 0004) اجرا کنید. عکس در مرورگر به مربع ۵۱۲ پیکسل فشرده می‌شود. اگر کد را قبل از SQL آپلود کنید، سایت همچنان کار می‌کند ولی عکس‌ها دیده نمی‌شوند.
