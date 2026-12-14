-- =====================================================================
-- TomatoAI community feed (posts, likes, comments, profiles), post-image storage,
-- the admin audit log and an admin credit grant.
--
-- Run once in the Supabase SQL editor (Dashboard -> SQL Editor), after supabase-growth.sql.
-- Safe to re-run. Needs SUPABASE_SERVICE_ROLE_KEY on the server.
--
-- Security model (same as supabase-growth.sql and supabase-short-links.sql): row-level security is ON
-- with NO policies, and anon/authenticated lose every privilege. The browser never talks to these
-- tables; it goes through /api/community/*, which checks sign-in, bans, sizes and rate limits and then
-- uses the service role. So nobody holding the public anon key can read hidden posts, forge likes,
-- or post as someone else.
-- =====================================================================

-- ── Profiles ─────────────────────────────────────────────────────────
create table if not exists public.community_profiles (
  uid           uuid primary key,              -- = auth.users.id
  display_name  text not null check (char_length(display_name) between 2 and 40),
  bio           text not null default '' check (char_length(bio) <= 160),
  avatar_style  text not null default 'tomato' check (avatar_style ~ '^[a-z-]{2,20}$'),
  avatar_seed   text not null check (avatar_seed ~ '^[A-Za-z0-9_-]{1,32}$'),
  banned        boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ── Posts ────────────────────────────────────────────────────────────
create table if not exists public.community_posts (
  id             uuid primary key default gen_random_uuid(),
  uid            uuid not null references public.community_profiles(uid) on delete cascade,
  body           text not null default '' check (char_length(body) <= 2200),
  images         jsonb not null default '[]'::jsonb check (jsonb_typeof(images) = 'array' and jsonb_array_length(images) <= 4),
  like_count     integer not null default 0,
  comment_count  integer not null default 0,
  hidden         boolean not null default false,   -- set by a moderator
  created_at     timestamptz not null default now(),
  check (char_length(body) > 0 or jsonb_array_length(images) > 0)
);
create index if not exists community_posts_feed_idx on public.community_posts (hidden, created_at desc);
create index if not exists community_posts_uid_idx  on public.community_posts (uid, created_at desc);

-- ── Likes ────────────────────────────────────────────────────────────
create table if not exists public.community_likes (
  post_id     uuid not null references public.community_posts(id) on delete cascade,
  uid         uuid not null,
  created_at  timestamptz not null default now(),
  primary key (post_id, uid)
);
create index if not exists community_likes_uid_idx on public.community_likes (uid);

-- ── Comments ─────────────────────────────────────────────────────────
create table if not exists public.community_comments (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.community_posts(id) on delete cascade,
  uid         uuid not null,
  body        text not null check (char_length(body) between 1 and 500),
  created_at  timestamptz not null default now()
);
create index if not exists community_comments_post_idx on public.community_comments (post_id, created_at desc);

-- Keep comment_count exact.
create or replace function public.community_comment_count() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_post uuid := coalesce(new.post_id, old.post_id);
begin
  update public.community_posts set comment_count = (select count(*) from public.community_comments where post_id = v_post) where id = v_post;
  return null;
end $$;
drop trigger if exists community_comment_count_trg on public.community_comments;
create trigger community_comment_count_trg after insert or delete on public.community_comments
  for each row execute function public.community_comment_count();

-- Like / unlike in one statement, returns the new state and count.
create or replace function public.community_toggle_like(p_post uuid, p_uid uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_liked boolean; v_count integer;
begin
  delete from public.community_likes where post_id = p_post and uid = p_uid;
  if found then
    v_liked := false;
  else
    insert into public.community_likes (post_id, uid) values (p_post, p_uid) on conflict do nothing;
    v_liked := true;
  end if;
  update public.community_posts set like_count = (select count(*) from public.community_likes where post_id = p_post)
   where id = p_post returning like_count into v_count;
  return jsonb_build_object('liked', v_liked, 'likeCount', coalesce(v_count, 0));
end $$;

-- ── Admin audit log ──────────────────────────────────────────────────
create table if not exists public.admin_audit_log (
  id       bigserial primary key,
  at       timestamptz not null default now(),
  actor    text not null,
  action   text not null,
  target   text,
  ip       text,
  details  jsonb
);
create index if not exists admin_audit_log_at_idx on public.admin_audit_log (at desc);
-- Append-only, even for the service role's ordinary use: no updates, no deletes.
create or replace function public.admin_audit_log_readonly() returns trigger
language plpgsql as $$ begin raise exception 'admin_audit_log is append-only'; end $$;
drop trigger if exists admin_audit_log_readonly_trg on public.admin_audit_log;
create trigger admin_audit_log_readonly_trg before update or delete on public.admin_audit_log
  for each row execute function public.admin_audit_log_readonly();

-- ── Admin: grant bonus credits (atomic) ──────────────────────────────
create or replace function public.admin_grant_credits(p_uid uuid, p_amount integer) returns integer
language plpgsql security definer set search_path = public as $$
declare v integer;
begin
  if p_amount is null or p_amount = 0 or abs(p_amount) > 100000 then raise exception 'bad amount'; end if;
  perform public.growth_ensure(p_uid);
  update public.growth_profiles set credits = greatest(credits + p_amount, 0) where uid = p_uid returning credits into v;
  return v;
end $$;

-- ── Lock everything to the server ───────────────────────────────────
alter table public.community_profiles enable row level security;
alter table public.community_posts    enable row level security;
alter table public.community_likes    enable row level security;
alter table public.community_comments enable row level security;
alter table public.admin_audit_log    enable row level security;

revoke all on public.community_profiles, public.community_posts, public.community_likes,
              public.community_comments, public.admin_audit_log from anon, authenticated;
revoke all on function public.community_toggle_like(uuid, uuid) from public, anon, authenticated;
revoke all on function public.admin_grant_credits(uuid, integer) from public, anon, authenticated;
revoke all on function public.community_comment_count() from public, anon, authenticated;

-- ── Post images: public-read bucket, written only by the server ─────
-- Files are readable by URL (that is how the feed shows them) but only the service role can upload or
-- delete: there are no storage policies for anon/authenticated. 2 MB per file, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community', 'community', true, 2097152, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do update set public = true, file_size_limit = 2097152,
  allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

-- Moderation cheat sheet (the admin dashboard does all of this for you):
--   update public.community_posts set hidden = true where id = '...';
--   update public.community_profiles set banned = true where uid = '...';
