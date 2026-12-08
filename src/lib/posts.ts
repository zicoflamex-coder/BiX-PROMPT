import type { Category, Prompt } from '../data/types';
import { authErrorCode } from './authErrors';
import { parseCaption } from './caption';
import type { CompressedImage } from './image';
import { rowToPrompt, type DbPromptRow } from './rows';
import { supabase } from './supabase';

const BUCKET = 'prompt-images';
const PAGE_LIMIT = 300;

export interface PostInput {
  body: string;
  caption: string;
  model: string;
  categoryId: string;
}

const uuid = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

/** Categories plus the newest posts (with their authors) in one round trip. Throws when either request fails. */
export async function loadCatalog(): Promise<{ categories: Category[]; prompts: Prompt[] }> {
  if (!supabase) throw new Error('disabled');
  const client = supabase;
  const [cats, rows] = await Promise.all([
    client.from('categories').select('id, name_fa, name_en').order('sort_order', { ascending: true }),
    client
      .from('prompts')
      .select('id, user_id, caption, body, model, category_id, tags, image_path, image_width, image_height, like_count, created_at, profiles!prompts_user_id_fkey(username, display_name)')
      .order('created_at', { ascending: false })
      .limit(PAGE_LIMIT),
  ]);
  if (cats.error) throw cats.error;
  if (rows.error) throw rows.error;
  const publicUrl = (path: string): string => client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  return {
    categories: (cats.data ?? []).map((c: { id: string; name_fa: string; name_en: string }) => ({ id: c.id, fa: c.name_fa, en: c.name_en })),
    prompts: (rows.data ?? []).map((r: DbPromptRow) => rowToPrompt(r, publicUrl)),
  };
}

const uploadError = (err: { code?: string | null; message?: string | null }): string => {
  const code = authErrorCode(err);
  return code === 'unknown' ? 'upload_failed' : code;
};

/** Uploads the image, then inserts the row; the image is removed again if the insert fails. */
export async function publishPost(userId: string, input: PostInput, image: CompressedImage): Promise<{ id: string } | { error: string }> {
  if (!supabase) return { error: 'disabled' };
  const path = `${userId}/${uuid()}.${image.ext}`;
  const up = await supabase.storage.from(BUCKET).upload(path, image.blob, {
    contentType: image.blob.type,
    cacheControl: '31536000',
    upsert: false,
  });
  if (up.error) return { error: uploadError(up.error) };
  const ins = await supabase
    .from('prompts')
    .insert({
      user_id: userId,
      caption: input.caption,
      body: input.body,
      model: input.model,
      category_id: input.categoryId,
      tags: parseCaption(input.caption).tags,
      image_path: path,
      image_width: image.width,
      image_height: image.height,
    })
    .select('id')
    .single();
  if (ins.error) {
    await supabase.storage.from(BUCKET).remove([path]);
    return { error: authErrorCode(ins.error) };
  }
  return { id: (ins.data as { id: string }).id };
}

/** Returns null on success, otherwise an error code. A write that matched no row (not the owner) is reported as 'forbidden'. */
export async function updatePost(id: string, input: PostInput): Promise<string | null> {
  if (!supabase) return 'disabled';
  const { data, error } = await supabase
    .from('prompts')
    .update({
      caption: input.caption,
      body: input.body,
      model: input.model,
      category_id: input.categoryId,
      tags: parseCaption(input.caption).tags,
    })
    .eq('id', id)
    .select('id');
  if (error) return authErrorCode(error);
  return data && data.length > 0 ? null : 'forbidden';
}

export async function removePost(post: Prompt): Promise<string | null> {
  if (!supabase) return 'disabled';
  const { data, error } = await supabase.from('prompts').delete().eq('id', post.id).select('id');
  if (error) return authErrorCode(error);
  if (!data || data.length === 0) return 'forbidden';
  if (post.imagePath) await supabase.storage.from(BUCKET).remove([post.imagePath]); // best effort
  return null;
}
