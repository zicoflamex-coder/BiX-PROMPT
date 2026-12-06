-- BiX PROMPT · migration 0001 · profiles + sign-up trigger
-- Run once in Supabase: SQL Editor → New query → paste → Run.

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  username     text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null check (char_length(display_name) between 1 and 50),
  bio          text check (bio is null or char_length(bio) <= 280),
  website      text check (website is null or (char_length(website) <= 100 and website ~* '^https?://[^\s]+$')),
  telegram     text check (telegram is null or telegram ~ '^[A-Za-z0-9_.]{1,32}$'),
  instagram    text check (instagram is null or instagram ~ '^[A-Za-z0-9_.]{1,32}$'),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Profiles are public; only the owner can change their own row.
-- There is no insert/delete policy: rows are created by the trigger below
-- and removed automatically when the auth user is deleted.
create policy "profiles are public"
  on public.profiles for select using (true);

create policy "users update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Creates the profile row when someone signs up. Username comes from the
-- sign-up form; if it is invalid or taken, a free one is generated.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  base text;
  candidate text;
  n int := 0;
begin
  base := lower(regexp_replace(
    coalesce(nullif(new.raw_user_meta_data ->> 'username', ''), split_part(coalesce(new.email, ''), '@', 1)),
    '[^a-zA-Z0-9_]', '', 'g'));
  if char_length(base) < 3 then
    base := 'user' || substr(md5(new.id::text), 1, 6);
  end if;
  base := left(base, 20);
  candidate := base;
  while exists (select 1 from public.profiles p where p.username = candidate) loop
    n := n + 1;
    candidate := left(base, 20 - char_length(n::text) - 1) || '_' || n::text;
  end loop;

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    candidate,
    coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'display_name'), 50), ''), candidate)
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Lets the sign-up form check a username before creating the account.
create function public.username_available(u text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.profiles where username = lower(u));
$$;

grant execute on function public.username_available(text) to anon, authenticated;

-- Explicit table privileges, so this works even when the project was created with
-- "Grant API access to new tables automatically" switched off. Row Level Security
-- above still decides which rows are visible/editable; only the listed columns can be updated.
grant select on public.profiles to anon, authenticated;
grant update (display_name, username, bio, website, telegram, instagram) on public.profiles to authenticated;
