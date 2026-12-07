-- BiX PROMPT · migration 0003 · post reports + admin moderation
-- Run once in Supabase SQL Editor (after 0001 and 0002).

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  prompt_id   uuid not null references public.prompts (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason      text not null check (reason in ('inappropriate', 'unsafe', 'copyright', 'spam', 'other')),
  details     text not null default '' check (char_length(details) <= 500),
  status      text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at  timestamptz not null default now(),
  unique (prompt_id, reporter_id)
);

create index reports_status_idx on public.reports (status, created_at desc);

alter table public.reports enable row level security;

-- A reporter sees only their own reports; admins see all.
create policy "reporters and admins read reports"
  on public.reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_admin());
create policy "users file their own reports"
  on public.reports for insert to authenticated
  with check (reporter_id = auth.uid());
create policy "admins update reports"
  on public.reports for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admins delete reports"
  on public.reports for delete to authenticated
  using (public.is_admin());

grant select on public.reports to authenticated;
grant insert (prompt_id, reporter_id, reason, details) on public.reports to authenticated;
grant update (status) on public.reports to authenticated;
grant delete on public.reports to authenticated;

-- At most 20 reports per user per 24 hours (stops report spam).
create function public.limit_daily_reports() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.reports
        where reporter_id = new.reporter_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'daily_report_limit';
  end if;
  return new;
end;
$$;

create trigger reports_daily_limit
  before insert on public.reports
  for each row execute function public.limit_daily_reports();
