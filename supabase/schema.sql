-- O'Briens Awards: run this once in Supabase > SQL Editor > New query > Run.

-- Phase and locked nominees, one row for the real vote and one for test mode.
create table if not exists config (
  mode text primary key check (mode in ('real','test')),
  phase text not null default 'nominate' check (phase in ('nominate','final','closed')),
  nominees jsonb
);
insert into config (mode) values ('real'), ('test') on conflict do nothing;

-- Personal voting codes. Only a hash is stored, never the code itself,
-- and nothing links a code to a ballot.
create table if not exists codes (
  code_hash text primary key,
  voted_nominate boolean not null default false,
  voted_final boolean not null default false
);

-- Ballots. No voter, no code, no timestamp: just the picks.
create table if not exists ballots (
  id uuid primary key default gen_random_uuid(),
  mode text not null check (mode in ('real','test')),
  round text not null check (round in ('nominate','final')),
  picks jsonb not null
);

-- Lock every table: browsers can't read or write anything directly.
-- Only the Vercel API (with the service role key) can.
alter table config enable row level security;
alter table codes enable row level security;
alter table ballots enable row level security;

-- Casting a vote in one step, so a code can never be used twice in a round.
create or replace function cast_vote(p_mode text, p_round text, p_code_hash text, p_picks jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare cur text; n int;
begin
  select phase into cur from config where mode = p_mode for update;
  if cur is null then return 'bad_mode'; end if;
  if cur <> p_round then return 'closed'; end if;
  if p_mode = 'real' then
    if p_round = 'nominate' then
      update codes set voted_nominate = true where code_hash = p_code_hash and not voted_nominate;
    else
      update codes set voted_final = true where code_hash = p_code_hash and not voted_final;
    end if;
    get diagnostics n = row_count;
    if n = 0 then
      if exists (select 1 from codes where code_hash = p_code_hash) then return 'already'; end if;
      return 'bad_code';
    end if;
  end if;
  insert into ballots (mode, round, picks) values (p_mode, p_round, p_picks);
  return 'ok';
end $$;
revoke execute on function cast_vote(text, text, text, jsonb) from public, anon, authenticated;
