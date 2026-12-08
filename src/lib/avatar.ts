import type { Profile } from '../data/types';
import { authErrorCode } from './authErrors';
import { BUCKET } from './catalog';
import { uuid } from './ids';
import { compressAvatar, validateImageFile } from './image';
import { supabase } from './supabase';

/** Public URL of a stored picture, or '' when no database is connected. */
export const storedImageUrl = (path: string): string =>
  supabase ? supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl : '';

/** Uploads a new profile picture, points the profile at it, then removes the previous file. */
export async function uploadAvatar(userId: string, file: File, oldPath?: string | null): Promise<{ profile: Profile } | { error: string }> {
  if (!supabase) return { error: 'disabled' };
  const problem = validateImageFile(file);
  if (problem) return { error: problem };
  let image;
  try {
    image = await compressAvatar(file);
  } catch {
    return { error: 'upload_failed' };
  }
  const path = `${userId}/avatar-${uuid()}.${image.ext}`;
  const up = await supabase.storage.from(BUCKET).upload(path, image.blob, { contentType: image.blob.type, cacheControl: '31536000', upsert: false });
  if (up.error) {
    const code = authErrorCode(up.error);
    return { error: code === 'unknown' ? 'upload_failed' : code };
  }
  const { data, error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', userId).select().single();
  if (error) {
    await supabase.storage.from(BUCKET).remove([path]);
    return { error: authErrorCode(error) };
  }
  if (oldPath) await supabase.storage.from(BUCKET).remove([oldPath]); // best effort
  return { profile: data as Profile };
}
