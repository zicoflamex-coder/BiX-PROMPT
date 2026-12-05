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
  created_at: string;
}
