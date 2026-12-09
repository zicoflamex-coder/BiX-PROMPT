import type { Comment } from '../data/types';
import { authErrorCode } from './authErrors';
import { storedImageUrl } from './avatar';
import { rowToComment, type DbCommentRow } from './rows';
import { supabase } from './supabase';

export const COMMENT_LIMIT = 50;

/** The newest comments of a post, with their authors. */
export async function loadComments(promptId: string): Promise<{ comments: Comment[] } | { error: string }> {
  if (!supabase) return { error: 'disabled' };
  const { data, error } = await supabase
    .from('comments')
    .select('id, prompt_id, user_id, body, created_at, profiles!comments_user_id_fkey(username, display_name, avatar_path)')
    .eq('prompt_id', promptId)
    .order('created_at', { ascending: false })
    .limit(COMMENT_LIMIT);
  if (error) return { error: authErrorCode(error) };
  return { comments: (data ?? []).map((r: DbCommentRow) => rowToComment(r, storedImageUrl)) };
}

/** Inserts a comment; returns its id and timestamp so the caller can show it without reloading. */
export async function addComment(promptId: string, userId: string, body: string): Promise<{ id: string; createdAt: string } | { error: string }> {
  if (!supabase) return { error: 'disabled' };
  const { data, error } = await supabase
    .from('comments')
    .insert({ prompt_id: promptId, user_id: userId, body })
    .select('id, created_at')
    .single();
  if (error) return { error: authErrorCode(error) };
  return { id: (data as { id: string }).id, createdAt: (data as { created_at: string }).created_at };
}

/** Null on success. A delete that matched no row (not allowed) is reported as 'forbidden'. */
export async function removeComment(id: string): Promise<string | null> {
  if (!supabase) return 'disabled';
  const { data, error } = await supabase.from('comments').delete().eq('id', id).select('id');
  if (error) return authErrorCode(error);
  return data && data.length > 0 ? null : 'forbidden';
}
