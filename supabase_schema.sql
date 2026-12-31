-- Run this once in your Supabase project:
-- Dashboard  ->  SQL Editor  ->  New query  ->  paste  ->  Run.

create table if not exists public.responses (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  answer     text not null,
  question   text,
  user_agent text,
  created_at timestamptz not null default now()
);

-- Turn on row level security so the public key can do only what we allow.
alter table public.responses enable row level security;

-- Allow anyone using the publishable key to leave one reply (insert only).
drop policy if exists "anon can reply" on public.responses;
create policy "anon can reply"
  on public.responses
  for insert
  to anon
  with check (true);

-- No select / update / delete policy is given to anon on purpose,
-- so visitors cannot read or change other replies.
-- You read the replies yourself in: Dashboard -> Table editor -> responses.
