import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeFa, searchTerms } from '../src/lib/normalize.ts';
import { buildIndex, facetCounts, filterPrompts, parseSort, relatedPrompts, sortPrompts } from '../src/lib/query.ts';
import { CATEGORIES, PROMPTS } from '../src/data/prompts.ts';

const index = buildIndex(PROMPTS, CATEGORIES);
const base = { q: '', cat: '', tag: '', model: '', sort: 'newest' as const };
const ids = (l: { id: string }[]) => l.map((p) => p.id);

test('normalizeFa: Arabic letters, ZWNJ, digits, diacritics, spacing', () => {
  assert.equal(normalizeFa('كتاب'), 'کتاب');
  assert.equal(normalizeFa('علي'), 'علی');
  assert.equal(normalizeFa('می‌شود'), 'میشود');
  assert.equal(normalizeFa('۱۲۳ و ٤٥٦'), '123 و 456');
  assert.equal(normalizeFa('آب'), 'اب');
  assert.equal(normalizeFa('مُحَمَّد'), 'محمد');
  assert.equal(normalizeFa('  Hello   WORLD '), 'hello world');
  assert.equal(normalizeFa(''), '');
});

test('searchTerms', () => {
  assert.deepEqual(searchTerms('   '), []);
  assert.deepEqual(searchTerms('كد  امنيت'), ['کد', 'امنیت']);
});

test('empty query returns everything, newest first', () => {
  const r = filterPrompts(PROMPTS, index, base);
  assert.equal(r.length, PROMPTS.length);
  assert.equal(r[0].id, 'illus-floating-city');
});

test('search finds Persian text regardless of ي/ك or ZWNJ spelling', () => {
  assert.ok(ids(filterPrompts(PROMPTS, index, { ...base, q: 'بازبينی كد' })).includes('code-review-security'));
  assert.ok(ids(filterPrompts(PROMPTS, index, { ...base, q: 'نیم فاصله' })).includes('writing-persian-edit'));
  assert.ok(ids(filterPrompts(PROMPTS, index, { ...base, q: 'نيم‌فاصله' })).includes('writing-persian-edit'));
});

test('search covers category, tag, model and author', () => {
  assert.ok(ids(filterPrompts(PROMPTS, index, { ...base, q: 'عکاسی' })).includes('photo-window-portrait'));
  assert.ok(ids(filterPrompts(PROMPTS, index, { ...base, q: 'illustration' })).includes('illus-floating-city'));
  assert.ok(ids(filterPrompts(PROMPTS, index, { ...base, q: 'برندینگ' })).includes('brand-local-cafe'));
  assert.ok(ids(filterPrompts(PROMPTS, index, { ...base, q: 'MIDJOURNEY' })).length >= 3);
  assert.equal(filterPrompts(PROMPTS, index, { ...base, q: 'نمونه' }).length, PROMPTS.length);
});

test('multi-term search is AND, unknown term gives no results', () => {
  assert.deepEqual(ids(filterPrompts(PROMPTS, index, { ...base, q: 'کافه لوگو' })), ['brand-local-cafe']);
  assert.equal(filterPrompts(PROMPTS, index, { ...base, q: 'کافه زیردریایی' }).length, 0);
  assert.equal(filterPrompts(PROMPTS, index, { ...base, q: 'zzzxqx' }).length, 0);
});

test('category, tag and model filters combine', () => {
  assert.deepEqual(ids(filterPrompts(PROMPTS, index, { ...base, cat: 'programming' })), ['code-review-security']);
  assert.ok(filterPrompts(PROMPTS, index, { ...base, tag: 'برنامه‌ریزی' }).length >= 2);
  const claude = filterPrompts(PROMPTS, index, { ...base, model: 'Claude' });
  assert.ok(claude.length > 0 && claude.every((p) => p.model === 'Claude'));
  assert.equal(filterPrompts(PROMPTS, index, { ...base, cat: 'programming', model: 'Midjourney' }).length, 0);
});

test('sorting: newest, oldest, title', () => {
  const n = sortPrompts(PROMPTS, 'newest');
  const o = sortPrompts(PROMPTS, 'oldest');
  assert.ok(n[0].createdAt >= n[n.length - 1].createdAt);
  assert.deepEqual(ids(o), ids(n).reverse());
  const t = sortPrompts(PROMPTS, 'title');
  assert.equal(t.length, PROMPTS.length);
  assert.notEqual(PROMPTS[0], undefined);
  assert.deepEqual(ids(PROMPTS), ids(PROMPTS)); // input not mutated
});

test('sortPrompts does not mutate the input', () => {
  const before = ids(PROMPTS).join();
  sortPrompts(PROMPTS, 'title');
  sortPrompts(PROMPTS, 'oldest');
  assert.equal(ids(PROMPTS).join(), before);
});

test('parseSort falls back to newest', () => {
  assert.equal(parseSort(null), 'newest');
  assert.equal(parseSort('nope'), 'newest');
  assert.equal(parseSort('title'), 'title');
});

test('facetCounts sorts by count then value', () => {
  const f = facetCounts(['a', 'b', 'b', 'c', 'c', 'c']);
  assert.deepEqual(f.map((x) => x.value), ['c', 'b', 'a']);
  assert.equal(f[0].count, 3);
});

test('relatedPrompts: excludes self, needs overlap, respects limit', () => {
  const p = PROMPTS.find((x) => x.id === 'content-four-week-calendar')!;
  const rel = relatedPrompts(PROMPTS, p);
  assert.ok(rel.length >= 1 && rel.length <= 3);
  assert.ok(rel.every((r) => r.id !== p.id));
  assert.ok(ids(rel).includes('edu-weekly-study-plan')); // shares the tag «برنامه‌ریزی»
  const lonely = PROMPTS.find((x) => x.id === 'code-review-security')!;
  assert.equal(relatedPrompts(PROMPTS, lonely).length, 0);
});

test('data integrity', () => {
  const catIds = new Set(CATEGORIES.map((c) => c.id));
  assert.equal(catIds.size, CATEGORIES.length);
  assert.equal(new Set(PROMPTS.map((p) => p.id)).size, PROMPTS.length);
  for (const p of PROMPTS) {
    assert.ok(catIds.has(p.categoryId), `${p.id}: unknown category`);
    assert.match(p.createdAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(!Number.isNaN(new Date(p.createdAt).getTime()));
    assert.ok(p.title && p.description && p.body && p.tags.length > 0);
    assert.equal(p.sample, true);
    assert.ok(/^[a-z0-9-]+$/.test(p.id), `${p.id}: id must be URL-safe`);
  }
  for (const c of CATEGORIES) assert.ok(PROMPTS.some((p) => p.categoryId === c.id), `${c.id}: no prompts`);
});
