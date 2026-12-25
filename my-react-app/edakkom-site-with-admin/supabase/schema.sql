-- ════════════════════════════════════════════════════════════════
--  edakkom.com — Supabase database setup
--  Run this whole file once in Supabase → SQL Editor → New query.
--  Safe to re-run: it uses IF NOT EXISTS / OR REPLACE where possible.
-- ════════════════════════════════════════════════════════════════

-- ——— Admins ———————————————————————————————————————————————
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists "admins read admins" on public.admins;
create policy "admins read admins" on public.admins for select using (public.is_admin());

-- ——— Public submissions (photos, stories, corrections) ————————————
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  type text not null default 'photo',
  name text not null,
  contact text not null,            -- private: never exposed publicly
  title text not null,
  description text not null,
  year text,
  location text,
  credit_name boolean not null default true,
  storage_path text,
  language text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text
);
alter table public.submissions enable row level security;
-- image or video, for submissions that carry a file (added for video uploads)
alter table public.submissions add column if not exists media_type text
  check (media_type in ('image', 'video'));

drop policy if exists "anyone can submit" on public.submissions;
create policy "anyone can submit" on public.submissions
  for insert to anon, authenticated
  with check (status = 'pending' and admin_note is null and char_length(description) <= 10000);

drop policy if exists "admins manage submissions" on public.submissions;
create policy "admins manage submissions" on public.submissions
  for all using (public.is_admin()) with check (public.is_admin());

-- ——— Published content tables ——————————————————————————————
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  storage_path text not null,
  title_en text not null,
  title_ml text,
  caption_en text,
  caption_ml text,
  category text not null default 'historical'
    check (category in ('historical','village','education','religious','festivals','people','development','nature')),
  era text not null default 'old' check (era in ('old', 'new')),
  year text,
  credit text,
  published boolean not null default true,
  submission_id uuid references public.submissions (id) on delete set null
);

create table if not exists public.news_posts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  date date not null default current_date,
  tag_en text,
  tag_ml text,
  title_en text not null,
  title_ml text,
  body_en text not null,
  body_ml text,
  photo_url text,
  published boolean not null default true
);

create table if not exists public.timeline_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  sort_year integer not null,
  when_label text not null,
  title_en text not null,
  title_ml text,
  body_en text not null,
  body_ml text,
  source text,
  photo_url text,
  published boolean not null default true
);

create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  role_en text,
  role_ml text,
  story_en text,
  story_ml text,
  photo_url text,
  consent_confirmed boolean not null default false,
  published boolean not null default false,
  -- a profile can only be published once consent is recorded
  constraint people_consent_before_publish check (not published or consent_confirmed)
);

-- Videos shown with the reels on the homepage. storage_path is in the
-- 'videos' bucket; poster_path (a still frame) is in the 'photos' bucket.
create table if not exists public.video_items (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  storage_path text not null,
  poster_path text,
  title_en text not null,
  title_ml text,
  caption_en text,
  caption_ml text,
  credit text,
  published boolean not null default true,
  submission_id uuid references public.submissions (id) on delete set null
);

do $$
declare t text;
begin
  foreach t in array array['gallery_items', 'news_posts', 'timeline_events', 'people', 'video_items'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "public reads published" on public.%I', t);
    execute format('create policy "public reads published" on public.%I for select using (published or public.is_admin())', t);
    execute format('drop policy if exists "admins write" on public.%I', t);
    execute format('create policy "admins write" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- ——— Photo storage ———————————————————————————————————————————
-- Public bucket: published photos are served by URL. Uploads are limited
-- to images up to 10 MB. Visitors may only upload into submissions/.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 10485760, array['image/jpeg','image/png','image/webp','image/heic','image/heif','image/gif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Video storage: public bucket, videos up to 50 MB (the Supabase free plan's
-- per-file limit; raise both on a paid plan for longer clips).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', true, 52428800, array['video/mp4','video/quicktime','video/webm','video/3gpp','video/x-m4v'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "visitors upload submissions" on storage.objects;
create policy "visitors upload submissions" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id in ('photos', 'videos') and (storage.foldername(name))[1] = 'submissions');

drop policy if exists "admins manage photos" on storage.objects;
create policy "admins manage photos" on storage.objects
  for all using (bucket_id in ('photos', 'videos') and public.is_admin())
  with check (bucket_id in ('photos', 'videos') and public.is_admin());

-- ——— Christmas contest: best Christmas tree and best pulkoodu ————————————
-- Visitors send 1–3 photos (photos bucket) and an optional video (videos
-- bucket) into submissions/. Judges approve, score and pick first and second
-- prize in /admin; visitors vote for People's choice. Dates live in
-- contest_settings: change them there (Table Editor) for next year's contest.
create table if not exists public.contest_settings (
  id smallint primary key default 1 check (id = 1),
  entries_close timestamptz not null default '2026-12-26 23:59:00+05:30',
  votes_close timestamptz not null default '2026-12-26 23:59:00+05:30',
  results_published boolean not null default false
);
insert into public.contest_settings (id) values (1) on conflict (id) do nothing;
alter table public.contest_settings enable row level security;
drop policy if exists "anyone reads contest settings" on public.contest_settings;
create policy "anyone reads contest settings" on public.contest_settings for select using (true);
drop policy if exists "admins change contest settings" on public.contest_settings;
create policy "admins change contest settings" on public.contest_settings
  for update using (public.is_admin()) with check (public.is_admin());

create table if not exists public.contest_entries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  category text not null check (category in ('tree', 'crib')),
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 2000),
  name text not null check (char_length(name) between 1 and 120),
  phone text not null check (char_length(phone) between 6 and 40),  -- private: never exposed publicly
  place text not null check (char_length(place) between 1 and 120),
  photo_paths text[] not null check (cardinality(photo_paths) between 1 and 3),
  video_path text,
  language text,
  status text not null default 'approved' check (status in ('pending', 'approved', 'rejected')),  -- entries go live at once; admins can reject
  score smallint check (score between 1 and 10),       -- judges only
  prize smallint check (prize in (1, 2)),              -- judges' first / second prize
  admin_note text
);
alter table public.contest_entries enable row level security;
-- At most one first and one second prize in each category.
create unique index if not exists contest_entries_one_prize on public.contest_entries (category, prize) where prize is not null;

drop policy if exists "anyone can enter before the deadline" on public.contest_entries;
create policy "anyone can enter before the deadline" on public.contest_entries
  for insert to anon, authenticated
  with check (
    status = 'approved' and score is null and prize is null and admin_note is null
    and now() <= (select entries_close from public.contest_settings where id = 1)
    and (select bool_and(p like 'submissions/%') from unnest(photo_paths) as p)
    and video_path like 'submissions/%'  -- a video is required
  );
drop policy if exists "admins manage contest entries" on public.contest_entries;
create policy "admins manage contest entries" on public.contest_entries
  for all using (public.is_admin()) with check (public.is_admin());

-- One vote per voter in each category. Voters sign in with Google (turn on
-- Authentication → Sign In / Providers → Google), so it is one vote per
-- Google account. Votes are written only
-- through contest_vote() and contest_unvote() below.
create table if not exists public.contest_votes (
  category text not null check (category in ('tree', 'crib')),
  voter uuid not null references auth.users (id) on delete cascade,
  entry_id uuid not null references public.contest_entries (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (category, voter)
);
alter table public.contest_votes enable row level security;
drop policy if exists "voters read their own votes" on public.contest_votes;
create policy "voters read their own votes" on public.contest_votes
  for select using (voter = auth.uid() or public.is_admin());

create or replace function public.contest_vote(entry uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare cat text;
begin
  if auth.uid() is null then raise exception 'Please sign in to vote'; end if;
  if now() > (select votes_close from contest_settings where id = 1) then raise exception 'Voting has closed'; end if;
  -- Votes need a Google account (one vote per account), not an anonymous session.
  if auth.uid() is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'Please sign in with Google to vote';
  end if;
  select category into cat from contest_entries where id = entry and status = 'approved';
  if cat is null then raise exception 'This entry is not open for votes'; end if;
  insert into contest_votes (category, voter, entry_id) values (cat, auth.uid(), entry)
  on conflict (category, voter) do update set entry_id = excluded.entry_id, created_at = now();
end;
$$;

create or replace function public.contest_unvote(cat text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if now() > (select votes_close from contest_settings where id = 1) then raise exception 'Voting has closed'; end if;
  delete from contest_votes where category = cat and voter = auth.uid();
end;
$$;
revoke execute on function public.contest_vote(uuid) from public, anon;
revoke execute on function public.contest_unvote(text) from public, anon;
grant execute on function public.contest_vote(uuid) to authenticated;
grant execute on function public.contest_unvote(text) to authenticated;

-- What visitors see: approved entries with their vote counts, without the
-- phone number or the judges' scores. Prizes show only once results are published.
create or replace view public.contest_entries_public as
select e.id, e.created_at, e.category, e.title, e.description, e.name, e.place, e.photo_paths, e.video_path,
       (select count(*) from public.contest_votes v where v.entry_id = e.id)::int as votes,
       case when s.results_published then e.prize end as prize
from public.contest_entries e
cross join public.contest_settings s
where e.status = 'approved' and s.id = 1;
grant select on public.contest_entries_public to anon, authenticated;

-- ——— API access ————————————————————————————————————————————————
-- Newer Supabase projects may not expose new tables to the site
-- automatically, so grant it here. Row level security (on for every table
-- above) still decides which rows each visitor can read or change.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;

-- ——— Make yourself an admin ————————————————————————————————————
-- 1. Supabase → Authentication → Users → Add user (email + password).
-- 2. Then run (with your email):
--
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'you@example.com';
