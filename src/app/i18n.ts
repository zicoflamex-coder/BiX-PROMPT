export type Lang = 'fa' | 'en';

const dict = {
  fa: {
    heroTitle: 'پرامپت‌های خوب را پیدا کن و به اشتراک بگذار',
    heroText: 'مجموعه‌ای فارسی از پرامپت‌ها برای تصویرسازی، نوشتن، برنامه‌نویسی و کسب‌وکار.',
    searchLabel: 'جست‌وجوی پرامپت',
    searchSoon: 'جست‌وجو در مرحله بعد فعال می‌شود',
    categories: 'دسته‌بندی‌ها',
    emptyTitle: 'هنوز پرامپتی منتشر نشده',
    emptyText: 'وقتی انتشار پرامپت فعال شود، جدیدترین‌ها اینجا نمایش داده می‌شوند.',
    theme: 'تغییر تم',
    language: 'English',
    footer: 'BiX PROMPT · رایگان و بدون پلن پولی',
    cats: ['تصویرسازی', 'عکاسی', 'طراحی گرافیک', 'معماری و دکوراسیون', 'تبلیغات و بازاریابی',
           'تولید محتوا', 'برنامه‌نویسی', 'نوشتن و نویسندگی', 'کسب‌وکار', 'آموزش'],
  },
  en: {
    heroTitle: 'Find great prompts and share your own',
    heroText: 'A Persian-first library of prompts for illustration, writing, coding and business.',
    searchLabel: 'Search prompts',
    searchSoon: 'Search turns on in the next phase',
    categories: 'Categories',
    emptyTitle: 'No prompts published yet',
    emptyText: 'Once publishing is enabled, the newest prompts will show up here.',
    theme: 'Toggle theme',
    language: 'فارسی',
    footer: 'BiX PROMPT · Free, no paid plans',
    cats: ['Illustration', 'Photography', 'Graphic design', 'Architecture & decor', 'Advertising & marketing',
           'Content creation', 'Programming', 'Writing', 'Business', 'Education'],
  },
};

export type Strings = typeof dict.fa;
export const strings = (lang: Lang): Strings => dict[lang];
