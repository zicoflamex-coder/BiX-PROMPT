-- BiX PROMPT · migration 0007 · comments
-- Run once in Supabase SQL Editor (after 0001-0006).

alter table public.prompts
  add column comment_count int not null default 0 check (comment_count >= 0);

create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  prompt_id  uuid not null references public.prompts (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index comments_prompt_idx on public.comments (prompt_id, created_at desc);
create index comments_user_idx on public.comments (user_id);

alter table public.comments enable row level security;

create policy "comments are public"
  on public.comments for select using (true);
create policy "users write their own comments"
  on public.comments for insert to authenticated with check (user_id = auth.uid());
-- The author, the owner of the post, and admins can remove a comment. There is no edit.
create policy "author, post owner or admin deletes comments"
  on public.comments for delete to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.prompts p where p.id = comments.prompt_id and p.user_id = auth.uid())
  );

grant select on public.comments to anon, authenticated;
grant insert (prompt_id, user_id, body) on public.comments to authenticated;
grant delete on public.comments to authenticated;

create function public.sync_comment_count() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.prompts set comment_count = comment_count + 1 where id = new.prompt_id;
  elsif tg_op = 'DELETE' then
    update public.prompts set comment_count = greatest(comment_count - 1, 0) where id = old.prompt_id;
  end if;
  return null;
end;
$$;

create trigger comments_sync_count
  after insert or delete on public.comments
  for each row execute function public.sync_comment_count();

-- At most 60 comments per user per 24 hours (stops comment spam).
create function public.limit_daily_comments() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.comments
        where user_id = new.user_id and created_at > now() - interval '1 day') >= 60 then
    raise exception 'daily_comment_limit';
  end if;
  return new;
end;
$$;

create trigger comments_daily_limit
  before insert on public.comments
  for each row execute function public.limit_daily_comments();
