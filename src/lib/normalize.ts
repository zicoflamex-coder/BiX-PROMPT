const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/**
 * Normalises Persian/Arabic text so that visually-equal strings compare equal:
 * Arabic ي/ك → ی/ک, آ/أ/إ → ا, digits → ASCII, diacritics, tatweel and
 * ZWNJ removed, lower-cased, whitespace collapsed.
 */
export function normalizeFa(input: string): string {
  return input
    .normalize('NFKC')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/[آأإٱ]/g, 'ا')
    .replace(/[\u064B-\u065F\u0670\u0640\u200C\u200D\u200E\u200F]/g, '')
    .replace(/[۰-۹٠-٩]/g, (d) => {
      const i = FA_DIGITS.indexOf(d);
      return String(i >= 0 ? i : AR_DIGITS.indexOf(d));
    })
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function searchTerms(query: string): string[] {
  const n = normalizeFa(query);
  return n ? n.split(' ') : [];
}
