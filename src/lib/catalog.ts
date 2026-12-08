import type { Category, Prompt } from '../data/types.ts';
import { rowToPrompt, type DbPromptRow } from './rows.ts';

/** The slice of the Supabase client the catalog needs (kept loose so tests can pass a fake). */
export interface CatalogDb {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  from: (table: string) => any;
  storage: { from: (bucket: string) => { getPublicUrl: (path: string) => { data: { publicUrl: string } } } };
}

export const BUCKET = 'prompt-images';
const PAGE_LIMIT = 300;

// The author is named through its foreign key: likes/saves/reports link prompts and profiles a second way,
// and a bare `profiles(...)` would then be ambiguous (HTTP 300).
const promptColumns = (withAvatar: boolean): string =>
  'id, user_id, caption, body, model, category_id, tags, image_path, image_width, image_height, like_count, created_at, ' +
  `profiles!prompts_user_id_fkey(username, display_name${withAvatar ? ', avatar_path' : ''})`;

/**
 * Categories plus the newest posts with their authors. Throws when a request fails.
 * If the database predates the avatar column, posts are loaded without avatars instead of failing.
 */
export async function loadCatalogWith(db: CatalogDb): Promise<{ categories: Category[]; prompts: Prompt[] }> {
  const categories = db.from('categories').select('id, name_fa, name_en').order('sort_order', { ascending: true });
  const posts = (withAvatar: boolean) =>
    db.from('prompts').select(promptColumns(withAvatar)).order('created_at', { ascending: false }).limit(PAGE_LIMIT);

  const [cats, firstTry] = await Promise.all([categories, posts(true)]);
  let rows = firstTry;
  if (rows.error && /avatar_path/.test(String(rows.error.message))) rows = await posts(false);
  if (cats.error) throw cats.error;
  if (rows.error) throw rows.error;

  const publicUrl = (path: string): string => db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  return {
    categories: (cats.data ?? []).map((c: { id: string; name_fa: string; name_en: string }) => ({ id: c.id, fa: c.name_fa, en: c.name_en })),
    prompts: (rows.data ?? []).map((r: DbPromptRow) => rowToPrompt(r, publicUrl)),
  };
}
