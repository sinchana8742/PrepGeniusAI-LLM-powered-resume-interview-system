-- PrepGenius AI: base schema (optional question bank table).
--
-- The question bank lives in src/data/generalQuestionsDb.ts and the app does not require this
-- table. Seed it with supabase/seed_general_questions.sql if you want the bank in the database.
--
-- Accounts, profiles, interview history, the practice calendar and aptitude results are in
--   supabase/migrations/20261003_auth_profiles_history_aptitude.sql
-- (the earlier, unused `interviews` table was replaced by `interview_records`).

create table if not exists public.general_questions (
  id text primary key,
  category text not null,            -- original sub category
  topic text not null,               -- fine grained topic (teamwork, leadership, ...)
  question text not null,
  difficulty text not null check (difficulty in ('easy','medium','hard')),
  experience_levels text[] not null, -- fresher, one_year, two_years, three_years, four_plus
  tags text[] not null default '{}',
  target_focus text,
  expected_key_points text[] not null default '{}',
  estimated_time_sec int not null default 90,
  active boolean not null default true
);

alter table public.general_questions enable row level security;
drop policy if exists "read questions" on public.general_questions;
create policy "read questions" on public.general_questions for select using (true);
