-- BiX PROMPT · migration 0004 · likes (public counter, private list) and saves (private)
-- Run once in Supabase SQL Editor (after 0001, 0002 and 0003).

-- Public like counter on every prompt, kept in sync by a trigger.
alter table public.prompts
  add column like_count int not null default 0 check (like_count >= 0);

create table public.likes (
  prompt_id  uuid not null references public.prompts (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (prompt_id, user_id)
);
create index likes_user_idx on public.likes (user_id);

create table public.saves (
  prompt_id  uuid not null references public.prompts (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (prompt_id, user_id)
);
create index saves_user_idx on public.saves (user_id);

alter table public.likes enable row level security;
alter table public.saves enable row level security;

-- Who liked or saved what stays private: each user can only see and change their own rows.
create policy "own likes: read"   on public.likes for select to authenticated using (user_id = auth.uid());
create policy "own likes: add"    on public.likes for insert to authenticated with check (user_id = auth.uid());
create policy "own likes: remove" on public.likes for delete to authenticated using (user_id = auth.uid());
create policy "own saves: read"   on public.saves for select to authenticated using (user_id = auth.uid());
create policy "own saves: add"    on public.saves for insert to authenticated with check (user_id = auth.uid());
create policy "own saves: remove" on public.saves for delete to authenticated using (user_id = auth.uid());

grant select, delete on public.likes to authenticated;
grant insert (prompt_id, user_id) on public.likes to authenticated;
grant select, delete on public.saves to authenticated;
grant insert (prompt_id, user_id) on public.saves to authenticated;

create function public.sync_like_count() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.prompts set like_count = like_count + 1 where id = new.prompt_id;
  elsif tg_op = 'DELETE' then
    update public.prompts set like_count = greatest(like_count - 1, 0) where id = old.prompt_id;
  end if;
  return null;
end;
$$;

create trigger likes_sync_count
  after insert or delete on public.likes
  for each row execute function public.sync_like_count();

-- updated_at should change only when the author edits the post, not when the counter moves.
drop trigger prompts_set_updated_at on public.prompts;
create trigger prompts_set_updated_at
  before update of caption, body, model, category_id, tags on public.prompts
  for each row execute function public.set_updated_at();
