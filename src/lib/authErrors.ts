interface ErrLike {
  code?: string | null;
  message?: string | null;
  status?: number | null;
}

/** Maps Supabase auth/database errors to a small set of codes the UI has translated messages for. */
export function authErrorCode(err: ErrLike | null | undefined): string {
  const code = (err?.code ?? '').toLowerCase();
  const msg = (err?.message ?? '').toLowerCase();
  if (code === 'user_already_exists' || code === 'email_exists' || msg.includes('already registered')) return 'user_already_exists';
  if (code === 'invalid_credentials' || msg.includes('invalid login credentials')) return 'invalid_credentials';
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) return 'email_not_confirmed';
  if (code === 'weak_password' || msg.includes('password should be at least')) return 'weak_password';
  if (code === 'same_password' || msg.includes('should be different')) return 'same_password';
  if (code.includes('rate_limit') || msg.includes('rate limit') || err?.status === 429) return 'rate_limit';
  if (msg.includes('daily_comment_limit')) return 'comment_limit';
  if (msg.includes('daily_report_limit')) return 'report_limit';
  if (msg.includes('daily_post_limit')) return 'daily_limit';
  if (code === '42501' || msg.includes('row-level security') || msg.includes('violates row')) return 'forbidden';
  if (msg.includes('exceeded the maximum') || msg.includes('mime type') || msg.includes('payload too large')) return 'upload_failed';
  if (code === '23505' || msg.includes('duplicate key')) return 'username_taken';
  if (msg.includes('failed to fetch') || msg.includes('network')) return 'network';
  return 'unknown';
}
