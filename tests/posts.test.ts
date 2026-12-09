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

import { displayCount, toggled } from '../src/lib/engagement.ts';
import { sortPrompts, parseSort } from '../src/lib/query.ts';

test('toggled adds or removes without mutating the input', () => {
  const a = new Set(['x']);
  const added = toggled(a, 'y');
  assert.deepEqual([...added].sort(), ['x', 'y']);
  assert.deepEqual([...toggled(added, 'x')], ['y']);
  assert.deepEqual([...a], ['x']);
});

test('displayCount never goes below zero', () => {
  assert.equal(displayCount(5, 1), 6);
  assert.equal(displayCount(5, -1), 4);
  assert.equal(displayCount(0, -1), 0);
  assert.equal(displayCount(undefined, undefined), 0);
  assert.equal(displayCount(undefined, 2), 2);
});

test('popular sort: most liked first, ties broken by newest, missing counts treated as 0', () => {
  const base = { ...rowToPrompt(row, (x) => x) };
  const mk = (id: string, likeCount: number | undefined, createdAt: string) => ({ ...base, id, likeCount, createdAt });
  const list = [mk('a', 2, '2026-12-01T00:00:00+00:00'), mk('b', 9, '2026-11-01T00:00:00+00:00'), mk('c', 2, '2026-12-05T00:00:00+00:00'), mk('d', undefined, '2026-12-06T00:00:00+00:00')];
  assert.deepEqual(sortPrompts(list, 'popular').map((p) => p.id), ['b', 'c', 'a', 'd']);
  assert.deepEqual(list.map((p) => p.id), ['a', 'b', 'c', 'd']); // input untouched
  assert.equal(parseSort('popular'), 'popular');
});

test('rowToPrompt carries the like counter', () => {
  assert.equal(rowToPrompt({ ...row, like_count: 7 }, (x) => x).likeCount, 7);
  assert.equal(rowToPrompt(row, (x) => x).likeCount, 0);
});

import { readFileSync } from 'node:fs';

test('regression: the author embed names its relationship (likes/saves make prompts↔profiles ambiguous → HTTP 300)', () => {
  const src = readFileSync(new URL('../src/lib/catalog.ts', import.meta.url), 'utf8');
  assert.ok(src.includes('profiles!prompts_user_id_fkey('), 'embed must use the explicit foreign-key hint');
  assert.ok(!/[ ,]profiles\(/.test(src), 'bare profiles(...) embed would be ambiguous');
  const rep = readFileSync(new URL('../src/lib/reports.ts', import.meta.url), 'utf8');
  assert.ok(rep.includes('profiles!reports_reporter_id_fkey('), 'reports embed must use the explicit hint too');
  // the hint refers to the constraint Postgres names from the inline reference in migration 0002
  const sql = readFileSync(new URL('../supabase/migrations/0002_prompts.sql', import.meta.url), 'utf8');
  assert.match(sql, /user_id\s+uuid not null references public\.profiles \(id\)/);
});

import { loadCatalogWith } from '../src/lib/catalog.ts';
import { squareCrop } from '../src/lib/image.ts';

test('squareCrop centres the largest square', () => {
  assert.deepEqual(squareCrop(1000, 600), { sx: 200, sy: 0, size: 600 });
  assert.deepEqual(squareCrop(600, 1000), { sx: 0, sy: 200, size: 600 });
  assert.deepEqual(squareCrop(500, 500), { sx: 0, sy: 0, size: 500 });
  assert.deepEqual(squareCrop(1001, 600), { sx: 200, sy: 0, size: 600 });
});

// A tiny stand-in for the Supabase client: records the requested columns and returns canned answers.
function fakeDb(mode: 'ok' | 'noAvatarColumn' | 'broken') {
  const calls: string[] = [];
  const dbRow = (avatar: boolean) => ({ ...row, profiles: { username: 'zico', display_name: 'زیکو', ...(avatar ? { avatar_path: 'u1/avatar-1.webp' } : {}) } });
  const db = {
    from: (table: string) => ({
      select: (cols: string) => {
        calls.push(`${table}|${cols}`);
        let result: { data: unknown; error: unknown };
        if (table === 'categories') result = { data: [{ id: 'cyberpunk', name_fa: 'سایبرپانک', name_en: 'Cyberpunk' }], error: null };
        else if (mode === 'broken') result = { data: null, error: { message: 'boom', code: '500' } };
        else if (mode === 'noAvatarColumn' && cols.includes('avatar_path')) result = { data: null, error: { message: 'column profiles_1.avatar_path does not exist', code: '42703' } };
        else result = { data: [dbRow(cols.includes('avatar_path'))], error: null };
        const q = { order: () => q, limit: () => q, then: (ok: (v: unknown) => unknown, bad?: (e: unknown) => unknown) => Promise.resolve(result).then(ok, bad) };
        return q;
      },
    }),
    storage: { from: () => ({ getPublicUrl: (p: string) => ({ data: { publicUrl: 'https://cdn/' + p } }) }) },
  };
  return { db, calls };
}

test('loadCatalogWith: loads posts with author avatars', async () => {
  const { db, calls } = fakeDb('ok');
  const c = await loadCatalogWith(db);
  assert.equal(c.prompts.length, 1);
  assert.equal(c.prompts[0].authorAvatarUrl, 'https://cdn/u1/avatar-1.webp');
  assert.equal(c.categories[0].id, 'cyberpunk');
  assert.ok(calls.some((x) => x.startsWith('prompts|') && x.includes('profiles!prompts_user_id_fkey(username, display_name, avatar_path)')));
});

test('loadCatalogWith: falls back to no avatars when the column is not there yet', async () => {
  const { db, calls } = fakeDb('noAvatarColumn');
  const c = await loadCatalogWith(db);
  assert.equal(c.prompts.length, 1);
  assert.equal(c.prompts[0].authorAvatarUrl, undefined);
  assert.equal(calls.filter((x) => x.startsWith('prompts|')).length, 2, 'one failed try, one retry');
  assert.ok(!calls[calls.length - 1].includes('avatar_path'));
});

test('loadCatalogWith: other errors are not swallowed', async () => {
  await assert.rejects(() => loadCatalogWith(fakeDb('broken').db), (e: { message: string }) => e.message === 'boom');
});

test('avatar migration constrains the path to the owner folder', () => {
  const sql = readFileSync(new URL('../supabase/migrations/0005_avatars.sql', import.meta.url), 'utf8');
  assert.match(sql, /avatar_path like id::text \|\| '\/%'/);
  assert.match(sql, /grant update \(avatar_path\) on public\.profiles to authenticated/);
});

import { formatCount } from '../src/lib/format.ts';

test('formatCount: compact counters', () => {
  assert.equal(formatCount(0, 'en'), '0');
  assert.equal(formatCount(999, 'en'), '999');
  assert.equal(formatCount(1200, 'en'), '1.2K');
  assert.equal(formatCount(15000, 'en'), '15K');
  assert.equal(formatCount(2_500_000, 'en'), '2.5M');
  assert.equal(formatCount(-5, 'en'), '0');
  assert.match(formatCount(7, 'fa'), /^[۰-۹]+$/);
  assert.match(formatCount(1200, 'fa'), /هزار/);
});

test('follows migration: private relations, public counters, no self-follow', () => {
  const sql = readFileSync(new URL('../supabase/migrations/0006_follows.sql', import.meta.url), 'utf8');
  assert.match(sql, /check \(follower_id <> followee_id\)/);
  assert.match(sql, /primary key \(follower_id, followee_id\)/);
  assert.equal((sql.match(/create policy/g) || []).length, 3);
  assert.ok(sql.includes('alter table public.follows enable row level security'));
  assert.ok(sql.includes('create trigger follows_sync_counts'));
  assert.ok(sql.includes('drop trigger profiles_set_updated_at'));
  // users must not be able to write the counters or choose someone else as the follower
  assert.ok(!/grant update[^;]*follower_count/.test(sql));
  assert.ok(sql.includes('with check (follower_id = auth.uid())'));
});

import { canDeleteComment, commentTotal } from '../src/lib/permissions.ts';
import { rowToComment } from '../src/lib/rows.ts';
import { commentSchema } from '../src/lib/validation.ts';

test('canDeleteComment: author, post owner or admin only', () => {
  const base = { commentUserId: 'c', postOwnerId: 'o', viewerId: null as string | null, isAdmin: false };
  assert.equal(canDeleteComment(base), false); // guest
  assert.equal(canDeleteComment({ ...base, viewerId: 'c' }), true); // author
  assert.equal(canDeleteComment({ ...base, viewerId: 'o' }), true); // owner of the post
  assert.equal(canDeleteComment({ ...base, viewerId: 'x' }), false); // someone else
  assert.equal(canDeleteComment({ ...base, viewerId: 'x', isAdmin: true }), true); // admin
  assert.equal(canDeleteComment({ ...base, viewerId: 'x', postOwnerId: undefined }), false);
  assert.equal(canDeleteComment({ ...base, viewerId: undefined, isAdmin: true }), false); // admin flag without a session
});

test('commentTotal: exact while the list is complete, else the larger known total', () => {
  assert.equal(commentTotal(0, 50, undefined), 0);
  assert.equal(commentTotal(3, 50, 99), 3);
  assert.equal(commentTotal(50, 50, 120), 120);
  assert.equal(commentTotal(50, 50, undefined), 50);
  assert.equal(commentTotal(50, 50, 10), 50);
});

test('rowToComment maps a row with author and avatar', () => {
  const c = rowToComment({ id: 'c1', prompt_id: 'p1', user_id: 'u9', body: 'سلام', created_at: '2026-12-09T10:00:00+00:00', profiles: { username: 'ali', display_name: 'علی', avatar_path: 'u9/avatar-1.webp' } }, (p) => 'https://cdn/' + p);
  assert.deepEqual(c, { id: 'c1', promptId: 'p1', userId: 'u9', body: 'سلام', createdAt: '2026-12-09T10:00:00+00:00', author: 'علی', authorUsername: 'ali', authorAvatarUrl: 'https://cdn/u9/avatar-1.webp' });
  const bare = rowToComment({ id: 'c2', prompt_id: 'p', user_id: 'u', body: 'x', created_at: 't', profiles: null }, (p) => p);
  assert.equal(bare.author, '—');
  assert.equal(bare.authorAvatarUrl, undefined);
});

test('commentSchema', () => {
  assert.equal(validate(commentSchema, { body: '  hi ' }).ok, true);
  const r = validate(commentSchema, { body: '  hi ' });
  assert.equal(r.ok && r.data.body, 'hi');
  const empty = validate(commentSchema, { body: '   ' });
  assert.equal(empty.ok, false);
  if (!empty.ok) assert.deepEqual(empty.errors, { body: 'required' });
  assert.equal(validate(commentSchema, { body: 'x'.repeat(500) }).ok, true);
  const long = validate(commentSchema, { body: 'x'.repeat(501) });
  assert.equal(long.ok, false);
  if (!long.ok) assert.deepEqual(long.errors, { body: 'commentLong' });
});

test('comment limit error code', () => {
  assert.equal(authErrorCode({ message: 'daily_comment_limit' }), 'comment_limit');
});

import { validate } from '../src/lib/validation.ts';

function fakeDb2(mode: 'noComment' | 'neither') {
  const calls: string[] = [];
  const db = {
    from: (table: string) => ({
      select: (cols: string) => {
        calls.push(`${table}|${cols}`);
        let result: { data: unknown; error: unknown };
        if (table === 'categories') result = { data: [], error: null };
        else if (cols.includes('avatar_path') && mode === 'neither') result = { data: null, error: { message: 'column profiles_1.avatar_path does not exist' } };
        else if (cols.includes('comment_count')) result = { data: null, error: { message: 'column prompts.comment_count does not exist' } };
        else result = { data: [{ ...row, profiles: { username: 'zico', display_name: 'زیکو' } }], error: null };
        const q = { order: () => q, limit: () => q, then: (ok: (v: unknown) => unknown, bad?: (e: unknown) => unknown) => Promise.resolve(result).then(ok, bad) };
        return q;
      },
    }),
    storage: { from: () => ({ getPublicUrl: (p: string) => ({ data: { publicUrl: 'https://cdn/' + p } }) }) },
  };
  return { db, calls };
}

test('loadCatalogWith: survives a database without the comment counter (and without avatars)', async () => {
  const a = fakeDb2('noComment');
  const c1 = await loadCatalogWith(a.db);
  assert.equal(c1.prompts.length, 1);
  assert.equal(c1.prompts[0].commentCount, 0);
  assert.equal(a.calls.filter((x) => x.startsWith('prompts|')).length, 2);

  const b = fakeDb2('neither');
  const c2 = await loadCatalogWith(b.db);
  assert.equal(c2.prompts.length, 1);
  assert.equal(b.calls.filter((x) => x.startsWith('prompts|')).length, 3, 'avatar fails, comment fails, plain succeeds');
  const last = b.calls[b.calls.length - 1];
  assert.ok(!last.includes('avatar_path') && !last.includes('comment_count'));
});

test('comments migration: public read, own write, owner/admin delete, counter + daily limit', () => {
  const sql = readFileSync(new URL('../supabase/migrations/0007_comments.sql', import.meta.url), 'utf8');
  assert.equal((sql.match(/create policy/g) || []).length, 3);
  assert.ok(sql.includes('alter table public.comments enable row level security'));
  assert.match(sql, /char_length\(btrim\(body\)\) between 1 and 500/);
  assert.ok(sql.includes('with check (user_id = auth.uid())'));
  assert.ok(sql.includes('public.is_admin()') && sql.includes('p.user_id = auth.uid()'));
  assert.ok(sql.includes('create trigger comments_sync_count') && sql.includes('create trigger comments_daily_limit'));
  assert.ok(!/grant update/.test(sql), 'comments cannot be edited');
  assert.match(sql, /grant insert \(prompt_id, user_id, body\) on public\.comments/);
  // the explicit hint in comments.ts names the constraint Postgres derives from the inline reference
  const src = readFileSync(new URL('../src/lib/comments.ts', import.meta.url), 'utf8');
  assert.ok(src.includes('profiles!comments_user_id_fkey('));
  assert.match(sql, /user_id\s+uuid not null references public\.profiles \(id\)/);
});
