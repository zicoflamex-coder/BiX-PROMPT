import type { Lang } from '../app/i18n.ts';

export function formatDate(iso: string, lang: Lang): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : 'en-US', { dateStyle: 'medium' }).format(d);
}

/** 1.2K / ۱٫۲ هزار style counter for profile statistics. */
export function formatCount(n: number, lang: Lang): string {
  return new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en', { notation: 'compact', maximumFractionDigits: 1 }).format(Math.max(0, n));
}
