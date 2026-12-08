-- =====================================================================
-- TomatoAI URL shortener: short_links table and an atomic hit counter.
--
-- Run once in the Supabase SQL editor (Dashboard -> SQL Editor). Safe to re-run.
-- Needs SUPABASE_SERVICE_ROLE_KEY on the server: until it is set, the shortener answers
-- "not available yet" and no link can be created.
--
-- Security model (same as supabase-growth.sql): row-level security ON with NO policies and the function
-- revoked from public/anon/authenticated, so only the server (service role) can read or write. Visitors
-- holding the public anon key cannot list other people's links or change where a link points.
--
-- To take down an abusive link:  update public.short_links set disabled = true where code = 'abc123';
-- =====================================================================

create table if not exists public.short_links (
  code        text primary key check (code ~ '^[A-Za-z0-9_-]{3,32}$'),
  url         text not null check (char_length(url) <= 2048 and url ~ '^https?://'),
  user_id     uuid not null,                 -- = auth.users.id of the creator
  created_at  timestamptz not null default now(),
  clicks      bigint not null default 0,
  last_click  timestamptz,
  disabled    boolean not null default false
);
create index if not exists short_links_user_idx on public.short_links (user_id, created_at desc);

alter table public.short_links enable row level security;
revoke all on public.short_links from anon, authenticated;

-- Returns the target and counts the click in one statement (no read-then-write race).
create or replace function public.short_link_hit(p_code text)
returns text
language sql
security definer
set search_path = public
as $$
  update public.short_links
     set clicks = clicks + 1, last_click = now()
   where code = p_code and not disabled
  returning url;
$$;

revoke all on function public.short_link_hit(text) from public, anon, authenticated;
