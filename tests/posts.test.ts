import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCaption } from '../src/lib/caption.ts';
import { fitWithin, validateImageFile } from '../src/lib/image.ts';
import { rowToPrompt, type DbPromptRow } from '../src/lib/rows.ts';
import { buildIndex, filterPrompts } from '../src/lib/query.ts';
import { authErrorCode } from '../src/lib/authErrors.ts';
import { MODELS } from '../src/data/models.ts';

test('parseCaption: tags are extracted, de-duplicated, lower-cased and removed from the text', () => {
  const r = parseCaption('غروب نئونی روی شهر #نئون #Neon #neon #GTA');
  assert.equal(r.text, 'غروب نئونی روی شهر');
  assert.deepEqual(r.tags, ['نئون', 'neon', 'gta']);
});

test('parseCaption: tags at the start, on new lines, with ZWNJ', () => {
  const r = parseCaption('#اول\nمتن بین\n#می\u200cشود #آخر');
  assert.deepEqual(r.tags, ['اول', 'می\u200cشود', 'آخر']);
  assert.equal(r.text, 'متن بین');
});

test('parseCaption: leaves URL fragments and lone # alone', () => {
  const r = parseCaption('see https://x.com/page#section and # alone and a#b');
  assert.deepEqual(r.tags, []);
  assert.equal(r.text, 'see https://x.com/page#section and # alone and a#b');
});

test('parseCaption: limits and edge cases', () => {
  assert.equal(parseCaption(Array.from({ length: 15 }, (_, i) => `#t${i}`).join(' ')).tags.length, 10);
  assert.deepEqual(parseCaption('#' + 'a'.repeat(31)).tags, []);
  assert.deepEqual(parseCaption(''), { text: '', tags: [] });
  assert.equal(parseCaption('  only   spaces  ').text, 'only spaces');
});

test('fitWithin keeps the aspect ratio and never upscales', () => {
  assert.deepEqual(fitWithin(4000, 3000, 1600), { width: 1600, height: 1200 });
  assert.deepEqual(fitWithin(3000, 4000, 1600), { width: 1200, height: 1600 });
  assert.deepEqual(fitWithin(800, 600, 1600), { width: 800, height: 600 });
  assert.deepEqual(fitWithin(10000, 1, 1600), { width: 1600, height: 1 });
});

test('validateImageFile', () => {
  assert.equal(validateImageFile(null), 'imageRequired');
  assert.equal(validateImageFile({ type: 'image/gif', size: 10 }), 'imageType');
  assert.equal(validateImageFile({ type: 'application/pdf', size: 10 }), 'imageType');
  assert.equal(validateImageFile({ type: 'image/png', size: 16 * 1024 * 1024 }), 'imageSize');
  for (const type of ['image/png', 'image/jpeg', 'image/webp']) assert.equal(validateImageFile({ type, size: 1000 }), null);
});

const row: DbPromptRow = {
  id: 'abc',
  user_id: 'u1',
  caption: 'یک شهر #نئون #cyber',
  body: 'x'.repeat(40),
  model: 'Nano Banana',
  category_id: 'cyberpunk',
  tags: ['نئون', 'cyber'],
  image_path: 'u1/a.webp',
  image_width: 1200,
  image_height: 1600,
  created_at: '2026-12-06T10:00:00+00:00',
  profiles: { username: 'zico', display_name: 'زیکو' },
};

test('rowToPrompt maps a database row', () => {
  const p = rowToPrompt(row, (path) => `https://cdn/${path}`);
  assert.equal(p.title, 'یک شهر');
  assert.equal(p.caption, 'یک شهر #نئون #cyber');
  assert.equal(p.imageUrl, 'https://cdn/u1/a.webp');
  assert.equal(p.author, 'زیکو');
  assert.equal(p.authorUsername, 'zico');
  assert.equal(p.sample, false);
  assert.equal(p.imageWidth, 1200);
  assert.deepEqual(p.tags, ['نئون', 'cyber']);
});

test('rowToPrompt tolerates missing/array author, null fields', () => {
  const a = rowToPrompt({ ...row, profiles: [{ username: 'a', display_name: 'A' }], caption: null, tags: null, image_width: null, image_height: null }, (x) => x);
  assert.equal(a.author, 'A');
  assert.equal(a.title, '');
  assert.deepEqual(a.tags, []);
  assert.equal(a.imageWidth, undefined);
  assert.equal(rowToPrompt({ ...row, profiles: null }, (x) => x).author, '—');
});

test('live posts are searchable by caption, tag, author handle and model', () => {
  const p = rowToPrompt(row, (x) => x);
  const cats = [{ id: 'cyberpunk', fa: 'سایبرپانک و نئون', en: 'Cyberpunk' }];
  const index = buildIndex([p], cats);
  const f = { q: '', cat: '', tag: '', model: '', sort: 'newest' as const };
  for (const q of ['شهر', 'نئون', 'ZICO', 'nano banana', 'سايبرپانك']) {
    assert.equal(filterPrompts([p], index, { ...f, q }).length, 1, q);
  }
  assert.equal(filterPrompts([p], index, { ...f, q: 'نه' + 'خیر' }).length, 0);
});

test('new error codes', () => {
  assert.equal(authErrorCode({ message: 'daily_post_limit' }), 'daily_limit');
  assert.equal(authErrorCode({ message: 'new row violates row-level security policy' }), 'forbidden');
  assert.equal(authErrorCode({ code: '42501' }), 'forbidden');
  assert.equal(authErrorCode({ message: 'The object exceeded the maximum allowed size' }), 'upload_failed');
});

test('model list has unique, short entries', () => {
  assert.equal(new Set(MODELS).size, MODELS.length);
  assert.ok(MODELS.every((m) => m.length >= 1 && m.length <= 40));
});

import { rowToReport } from '../src/lib/rows.ts';

test('rowToReport maps a report row', () => {
  const r = rowToReport({ id: 'r1', prompt_id: 'p1', reason: 'spam', details: null, status: 'open', created_at: '2026-12-07T01:00:00+00:00', profiles: { username: 'ali' } });
  assert.deepEqual(r, { id: 'r1', promptId: 'p1', reporter: 'ali', reason: 'spam', details: '', status: 'open', createdAt: '2026-12-07T01:00:00+00:00' });
  assert.equal(rowToReport({ id: 'r', prompt_id: 'p', reason: 'x', details: 'd', status: 'weird', created_at: 't', profiles: [{ username: 'z' }] }).status, 'open');
  assert.equal(rowToReport({ id: 'r', prompt_id: 'p', reason: 'x', details: 'd', status: 'resolved', created_at: 't', profiles: null }).reporter, '—');
});

test('report limit error code', () => {
  assert.equal(authErrorCode({ message: 'daily_report_limit' }), 'report_limit');
  assert.equal(authErrorCode({ message: 'daily_post_limit' }), 'daily_limit');
});
