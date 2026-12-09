-- BiX PROMPT · migration 0006 · following (public counters, private relationships)
-- Run once in Supabase SQL Editor (after 0001-0005).

alter table public.profiles
  add column follower_count  int not null default 0 check (follower_count  >= 0),
  add column following_count int not null default 0 check (following_count >= 0);

create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index follows_followee_idx on public.follows (followee_id);

alter table public.follows enable row level security;

-- Who follows whom stays private: everyone can see the counters, each user only their own follow list.
create policy "own follows: read"   on public.follows for select to authenticated using (follower_id = auth.uid());
create policy "own follows: add"    on public.follows for insert to authenticated with check (follower_id = auth.uid());
create policy "own follows: remove" on public.follows for delete to authenticated using (follower_id = auth.uid());

grant select, delete on public.follows to authenticated;
grant insert (follower_id, followee_id) on public.follows to authenticated;

create function public.sync_follow_counts() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.profiles set follower_count  = follower_count  + 1 where id = new.followee_id;
    update public.profiles set following_count = following_count + 1 where id = new.follower_id;
  elsif tg_op = 'DELETE' then
    update public.profiles set follower_count  = greatest(follower_count  - 1, 0) where id = old.followee_id;
    update public.profiles set following_count = greatest(following_count - 1, 0) where id = old.follower_id;
  end if;
  return null;
end;
$$;

create trigger follows_sync_counts
  after insert or delete on public.follows
  for each row execute function public.sync_follow_counts();

-- updated_at should change only when the owner edits their profile, not when a counter moves.
drop trigger profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update of display_name, username, bio, website, telegram, instagram, avatar_path on public.profiles
  for each row execute function public.set_updated_at();
