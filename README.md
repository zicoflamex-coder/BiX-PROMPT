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
