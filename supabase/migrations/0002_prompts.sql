-- BiX PROMPT · migration 0002 · categories, prompts, image storage, admin role
-- Run once in Supabase: SQL Editor → New query → paste → Run.
-- Requires 0001_profiles.sql to have been applied first.

-- ---------- admin role ----------
alter table public.profiles
  add column role text not null default 'user' check (role in ('user', 'admin'));

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
grant execute on function public.is_admin() to anon, authenticated;
-- (profiles.role is not in the column list granted for UPDATE in 0001, so users cannot promote themselves.)

-- ---------- categories ----------
create table public.categories (
  id         text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  name_fa    text not null,
  name_en    text not null,
  sort_order int  not null default 0
);
alter table public.categories enable row level security;
create policy "categories are public" on public.categories for select using (true);
grant select on public.categories to anon, authenticated;

insert into public.categories (id, name_fa, name_en, sort_order) values
  ('portrait',     'پرتره و چهره',              'Portrait',               1),
  ('cinematic',    'سینمایی',                   'Cinematic',              2),
  ('anime',        'انیمه و مانگا',             'Anime & Manga',          3),
  ('fantasy-scifi','فانتزی و علمی-تخیلی',       'Fantasy & Sci-fi',       4),
  ('architecture', 'معماری و دکوراسیون',        'Architecture & Interior',5),
  ('nature',       'طبیعت و منظره',             'Nature & Landscape',     6),
  ('concept-art',  'کانسپت آرت',                'Concept art',            7),
  ('3d-cgi',       'سه‌بعدی و CGI',             '3D & CGI',               8),
  ('logo-graphic', 'لوگو و گرافیک دیزاین',      'Logo & Graphic design',  9),
  ('fashion',      'مد و فشن',                  'Fashion',               10),
  ('cyberpunk',    'سایبرپانک و نئون',          'Cyberpunk & Neon',      11),
  ('photoreal',    'واقع‌گرایانه (فتورئال)',    'Photorealistic',        12),
  ('abstract',     'انتزاعی و مینیمال',         'Abstract & Minimal',    13),
  ('vehicles',     'خودرو و وسایل نقلیه',       'Cars & Vehicles',       14)
on conflict (id) do nothing;

-- ---------- prompts ----------
create table public.prompts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  caption      text not null default '' check (char_length(caption) <= 300),
  body         text not null check (char_length(body) between 30 and 4000),
  model        text not null check (char_length(model) between 1 and 40),
  category_id  text not null references public.categories (id),
  tags         text[] not null default '{}' check (cardinality(tags) <= 10),
  image_path   text not null check (char_length(image_path) <= 200 and image_path like user_id::text || '/%'),
  image_width  int check (image_width  is null or image_width  between 1 and 10000),
  image_height int check (image_height is null or image_height between 1 and 10000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index prompts_created_at_idx on public.prompts (created_at desc);
create index prompts_user_id_idx on public.prompts (user_id);

alter table public.prompts enable row level security;

create policy "prompts are public"
  on public.prompts for select using (true);
create policy "users insert own prompts"
  on public.prompts for insert to authenticated with check (user_id = auth.uid());
create policy "users update own prompts"
  on public.prompts for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner or admin deletes prompts"
  on public.prompts for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

grant select on public.prompts to anon, authenticated;
grant insert (user_id, caption, body, model, category_id, tags, image_path, image_width, image_height)
  on public.prompts to authenticated;
grant update (caption, body, model, category_id, tags) on public.prompts to authenticated;
grant delete on public.prompts to authenticated;

create trigger prompts_set_updated_at
  before update on public.prompts
  for each row execute function public.set_updated_at();

-- At most 30 new posts per user per 24 hours (protects the free storage quota).
create function public.limit_daily_prompts() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.prompts
        where user_id = new.user_id and created_at > now() - interval '1 day') >= 30 then
    raise exception 'daily_post_limit';
  end if;
  return new;
end;
$$;

create trigger prompts_daily_limit
  before insert on public.prompts
  for each row execute function public.limit_daily_prompts();

-- ---------- image storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('prompt-images', 'prompt-images', true, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "prompt images are public"
  on storage.objects for select using (bucket_id = 'prompt-images');
create policy "users upload own prompt images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'prompt-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owner or admin deletes prompt images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'prompt-images'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- ---------- make yourself admin (run separately, with your own username) ----------
-- update public.profiles set role = 'admin' where username = 'zico';
