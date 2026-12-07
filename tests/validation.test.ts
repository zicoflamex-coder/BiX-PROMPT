import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fieldErrors, newPasswordSchema, profileSchema, signInSchema, signUpSchema, validate } from '../src/lib/validation.ts';
import { authErrorCode } from '../src/lib/authErrors.ts';

const ok = { email: ' User@Example.com ', password: 'longenough1', displayName: ' علی ', username: ' Ali_99 ' };

test('signUp accepts valid input and normalises it', () => {
  const r = validate(signUpSchema, ok);
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.data.username, 'ali_99');
    assert.equal(r.data.displayName, 'علی');
    assert.equal(r.data.email, 'User@Example.com');
  }
});

test('signUp rejects bad fields with specific codes', () => {
  const r = validate(signUpSchema, { email: 'nope', password: 'short', displayName: '', username: 'a' });
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(r.errors, { email: 'emailInvalid', password: 'passwordShort', displayName: 'required', username: 'usernameInvalid' });
});

test('username rules', () => {
  for (const bad of ['ab', 'has space', 'علی_رضا', 'a'.repeat(21), 'bad-dash', '']) {
    assert.equal(validate(signUpSchema, { ...ok, username: bad }).ok, false, bad);
  }
  for (const good of ['abc', 'a_b_c', 'A1b2', 'x'.repeat(20)]) {
    assert.equal(validate(signUpSchema, { ...ok, username: good }).ok, true, good);
  }
});

test('password length limits (bcrypt caps at 72)', () => {
  assert.equal(validate(newPasswordSchema, { password: '1234567' }).ok, false);
  assert.equal(validate(newPasswordSchema, { password: '12345678' }).ok, true);
  assert.equal(validate(newPasswordSchema, { password: 'x'.repeat(73) }).ok, false);
});

test('missing fields give a code, not a zod message', () => {
  const r = validate(signInSchema, {});
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(r.errors, { email: 'required', password: 'required' });
});

const profile = { displayName: 'سارا', username: 'sara', bio: '', website: '', telegram: '', instagram: '' };

test('profile: optional fields may be empty, handles lose the @', () => {
  const r = validate(profileSchema, { ...profile, telegram: '@sara_ch', instagram: 'sara.ig', website: 'https://example.com/me' });
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.data.telegram, 'sara_ch');
    assert.equal(r.data.instagram, 'sara.ig');
  }
  assert.equal(validate(profileSchema, profile).ok, true);
});

test('profile: rejects unsafe or malformed values', () => {
  for (const website of ['javascript:alert(1)', 'ftp://x.com', 'example.com', 'https://', 'https://a b.com', 'http://' + 'a'.repeat(100) + '.com']) {
    assert.equal(validate(profileSchema, { ...profile, website }).ok, false, website);
  }
  for (const telegram of ['has space', '@', 'a'.repeat(33), 'نام']) {
    assert.equal(validate(profileSchema, { ...profile, telegram }).ok, false, telegram);
  }
  assert.equal(validate(profileSchema, { ...profile, bio: 'x'.repeat(281) }).ok, false);
  assert.equal(validate(profileSchema, { ...profile, bio: 'x'.repeat(280) }).ok, true);
  assert.equal(validate(profileSchema, { ...profile, displayName: 'x'.repeat(51) }).ok, false);
});

test('fieldErrors maps codes through a message table', () => {
  assert.deepEqual(fieldErrors({ email: 'emailInvalid', x: 'weird' }, { emailInvalid: 'E', required: 'R' }), { email: 'E', x: 'R' });
});

test('authErrorCode', () => {
  assert.equal(authErrorCode({ code: 'invalid_credentials' }), 'invalid_credentials');
  assert.equal(authErrorCode({ message: 'Invalid login credentials' }), 'invalid_credentials');
  assert.equal(authErrorCode({ message: 'User already registered' }), 'user_already_exists');
  assert.equal(authErrorCode({ code: 'email_not_confirmed' }), 'email_not_confirmed');
  assert.equal(authErrorCode({ code: 'over_email_send_rate_limit' }), 'rate_limit');
  assert.equal(authErrorCode({ status: 429 }), 'rate_limit');
  assert.equal(authErrorCode({ code: '23505' }), 'username_taken');
  assert.equal(authErrorCode({ message: 'TypeError: Failed to fetch' }), 'network');
  assert.equal(authErrorCode({ code: 'weak_password' }), 'weak_password');
  assert.equal(authErrorCode(null), 'unknown');
  assert.equal(authErrorCode({ message: 'something else' }), 'unknown');
});

import { postSchema } from '../src/lib/validation.ts';

test('postSchema', () => {
  const good = { body: 'x'.repeat(30), caption: '', model: 'Nano Banana', categoryId: 'portrait' };
  assert.equal(validate(postSchema, good).ok, true);
  const short = validate(postSchema, { ...good, body: 'x'.repeat(29) });
  assert.equal(short.ok, false);
  if (!short.ok) assert.deepEqual(short.errors, { body: 'bodyShort' });
  assert.equal(validate(postSchema, { ...good, body: 'x'.repeat(4001) }).ok, false);
  assert.equal(validate(postSchema, { ...good, caption: 'x'.repeat(301) }).ok, false);
  assert.equal(validate(postSchema, { ...good, caption: 'x'.repeat(300) }).ok, true);
  assert.equal(validate(postSchema, { ...good, model: '' }).ok, false);
  assert.equal(validate(postSchema, { ...good, categoryId: '' }).ok, false);
  const trimmed = validate(postSchema, { ...good, body: '  ' + 'y'.repeat(30) + '  ' });
  assert.equal(trimmed.ok && trimmed.data.body, 'y'.repeat(30));
});

import { reportSchema } from '../src/lib/validation.ts';
import { REPORT_REASONS } from '../src/data/reports.ts';

test('reportSchema', () => {
  for (const reason of REPORT_REASONS) assert.equal(validate(reportSchema, { reason, details: '' }).ok, true, reason);
  assert.equal(validate(reportSchema, { reason: 'bogus', details: '' }).ok, false);
  assert.equal(validate(reportSchema, { reason: 'spam', details: 'x'.repeat(501) }).ok, false);
  assert.equal(validate(reportSchema, { reason: 'spam', details: 'x'.repeat(500) }).ok, true);
  const bad = validate(reportSchema, { reason: 'bogus', details: 'x'.repeat(501) });
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.deepEqual(bad.errors, { reason: 'required', details: 'detailsLong' });
});
