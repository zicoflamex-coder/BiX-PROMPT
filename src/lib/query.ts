import type { Category, Prompt } from '../data/types.ts';
import { normalizeFa, searchTerms } from './normalize.ts';

export type SortKey = 'newest' | 'oldest' | 'title' | 'popular';
export const SORT_KEYS: readonly SortKey[] = ['newest', 'oldest', 'title', 'popular'];

export interface Filters {
  q: string;
  cat: string;
  tag: string;
  model: string;
  sort: SortKey;
}

export const parseSort = (v: string | null): SortKey =>
  SORT_KEYS.includes(v as SortKey) ? (v as SortKey) : 'newest';

/** One normalised searchable string per prompt: title, description, body, author, category, model, tags. */
export function buildIndex(prompts: Prompt[], categories: Category[]): Map<string, string> {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const index = new Map<string, string>();
  for (const p of prompts) {
    const c = byId.get(p.categoryId);
    index.set(
      p.id,
      normalizeFa([p.title, p.description, p.body, p.author, p.authorUsername ?? '', c?.fa ?? '', c?.en ?? '', p.model ?? '', ...p.tags].join(' ')),
    );
  }
  return index;
}

export function sortPrompts(list: Prompt[], sort: SortKey): Prompt[] {
  const copy = [...list];
  if (sort === 'title') return copy.sort((a, b) => a.title.localeCompare(b.title, 'fa'));
  if (sort === 'popular') {
    return copy.sort((a, b) => (b.likeCount ?? 0) - (a.likeCount ?? 0) || (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  }
  const dir = sort === 'oldest' ? 1 : -1;
  return copy.sort((a, b) => (a.createdAt < b.createdAt ? -dir : a.createdAt > b.createdAt ? dir : 0));
}

export function filterPrompts(prompts: Prompt[], index: Map<string, string>, f: Filters): Prompt[] {
  const terms = searchTerms(f.q);
  const matched = prompts.filter((p) => {
    if (f.cat && p.categoryId !== f.cat) return false;
    if (f.tag && !p.tags.includes(f.tag)) return false;
    if (f.model && p.model !== f.model) return false;
    if (terms.length === 0) return true;
    const hay = index.get(p.id) ?? '';
    return terms.every((t) => hay.includes(t));
  });
  return sortPrompts(matched, f.sort);
}

export function facetCounts(values: string[]): Array<{ value: string; count: number }> {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'fa'));
}

export function relatedPrompts(all: Prompt[], current: Prompt, limit = 3): Prompt[] {
  return all
    .filter((p) => p.id !== current.id)
    .map((p) => ({
      p,
      score: (p.categoryId === current.categoryId ? 1 : 0) + p.tags.filter((t) => current.tags.includes(t)).length,
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (a.p.createdAt < b.p.createdAt ? 1 : -1))
    .slice(0, limit)
    .map((x) => x.p);
}
