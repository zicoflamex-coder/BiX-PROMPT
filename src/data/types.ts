export interface Category {
  id: string;
  fa: string;
  en: string;
}

export interface Prompt {
  id: string;
  title: string;
  description: string;
  body: string;
  categoryId: string;
  tags: string[];
  model?: string;
  author: string;
  /** ISO date, YYYY-MM-DD */
  createdAt: string;
  /** true = demo content added by the project, not published by a real user */
  sample: boolean;
  // Present only on posts loaded from the database:
  userId?: string;
  authorUsername?: string;
  /** Raw caption as typed (hashtags included); `title` is the caption without hashtags. */
  caption?: string;
  imagePath?: string;
  imageUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  likeCount?: number;
  authorAvatarUrl?: string;
  commentCount?: number;
}

/** Row of public.profiles (snake_case, as returned by the database). */
export interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  website: string | null;
  telegram: string | null;
  instagram: string | null;
  role?: string;
  avatar_path?: string | null;
  follower_count?: number;
  following_count?: number;
  created_at: string;
}

export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export interface Report {
  id: string;
  promptId: string;
  /** username of the person who filed it */
  reporter: string;
  reason: string;
  details: string;
  status: ReportStatus;
  createdAt: string;
}

export interface Comment {
  id: string;
  promptId: string;
  userId: string;
  body: string;
  createdAt: string;
  author: string;
  authorUsername?: string;
  authorAvatarUrl?: string;
}
