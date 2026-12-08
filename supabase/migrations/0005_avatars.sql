-- BiX PROMPT · migration 0005 · profile pictures
-- Run once in Supabase SQL Editor (after 0001-0004).
-- Pictures are stored in the existing 'prompt-images' bucket under <user-id>/avatar-….webp,
-- so the storage policies from 0002 already cover upload and delete.

alter table public.profiles
  add column avatar_path text
  check (avatar_path is null or (char_length(avatar_path) <= 200 and avatar_path like id::text || '/%'));

grant update (avatar_path) on public.profiles to authenticated;
