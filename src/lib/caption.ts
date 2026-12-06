export const MAX_TAGS = 10;
export const MAX_TAG_LENGTH = 30;

// A hashtag starts at the beginning or after whitespace, so "https://x.com/#a" is left alone.
const HASHTAG = /(^|\s)#([\p{L}\p{N}_\u200c]+)/gu;

/** Splits a caption into plain text and de-duplicated, lower-cased hashtags (at most MAX_TAGS). */
export function parseCaption(raw: string): { text: string; tags: string[] } {
  const tags: string[] = [];
  const seen = new Set<string>();
  for (const m of raw.matchAll(HASHTAG)) {
    const tag = m[2].replace(/^\u200c+|\u200c+$/g, '').toLowerCase();
    if (tag && tag.length <= MAX_TAG_LENGTH && !seen.has(tag) && tags.length < MAX_TAGS) {
      seen.add(tag);
      tags.push(tag);
    }
  }
  const text = raw
    .replace(HASHTAG, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { text, tags };
}
