import type { Comment, Prompt, Report, ReportStatus } from '../data/types.ts';
import { parseCaption } from './caption.ts';

interface Author {
  username: string;
  display_name: string;
  avatar_path?: string | null;
}

/** A row of public.prompts as returned by the API, with the author embedded. */
export interface DbPromptRow {
  id: string;
  user_id: string;
  caption: string | null;
  body: string;
  model: string;
  category_id: string;
  tags: string[] | null;
  image_path: string;
  image_width: number | null;
  image_height: number | null;
  like_count?: number | null;
  comment_count?: number | null;
  created_at: string;
  profiles?: Author | Author[] | null;
}

export function rowToPrompt(row: DbPromptRow, imageUrl: (path: string) => string): Prompt {
  const author = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  const caption = row.caption ?? '';
  return {
    id: row.id,
    userId: row.user_id,
    title: parseCaption(caption).text,
    description: '',
    body: row.body,
    categoryId: row.category_id,
    tags: row.tags ?? [],
    model: row.model,
    author: author?.display_name ?? '—',
    authorUsername: author?.username,
    authorAvatarUrl: author?.avatar_path ? imageUrl(author.avatar_path) : undefined,
    createdAt: row.created_at,
    sample: false,
    caption,
    imagePath: row.image_path,
    imageUrl: imageUrl(row.image_path),
    imageWidth: row.image_width ?? undefined,
    imageHeight: row.image_height ?? undefined,
    likeCount: row.like_count ?? 0,
    commentCount: row.comment_count ?? 0,
  };
}

export interface DbReportRow {
  id: string;
  prompt_id: string;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
  profiles?: { username: string } | Array<{ username: string }> | null;
}

const STATUSES: readonly string[] = ['open', 'resolved', 'dismissed'];

export function rowToReport(row: DbReportRow): Report {
  const who = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  return {
    id: row.id,
    promptId: row.prompt_id,
    reporter: who?.username ?? '—',
    reason: row.reason,
    details: row.details ?? '',
    status: (STATUSES.includes(row.status) ? row.status : 'open') as ReportStatus,
    createdAt: row.created_at,
  };
}

export interface DbCommentRow {
  id: string;
  prompt_id: string;
  user_id: string;
  body: string;
  created_at: string;
  profiles?: Author | Author[] | null;
}

export function rowToComment(row: DbCommentRow, imageUrl: (path: string) => string): Comment {
  const who = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  return {
    id: row.id,
    promptId: row.prompt_id,
    userId: row.user_id,
    body: row.body,
    createdAt: row.created_at,
    author: who?.display_name ?? '—',
    authorUsername: who?.username,
    authorAvatarUrl: who?.avatar_path ? imageUrl(who.avatar_path) : undefined,
  };
}
