-- Tables.sql: the tables of the database, and who can see and change what.
-- Run it once, in the SQL Editor of Supabase. Then Functions.sql, Exercises.sql
-- and Friends.sql.
--
--   auth.users             made by Supabase: email and password of each account
--      |
--   users                  one line per account
--      |-- exercises       the ones of the app (owner_id is null) and the ones you create
--      |-- plan_exercises  the plan of the week   --> exercises
--      |-- workout_sets    each set you do        --> exercises
--
-- "references" links two tables: a set can only have an exercise that exists.
-- "on delete cascade": when an account is deleted, everything it has goes with it.

begin; -- all or nothing: if a line fails, none of it is done

create table users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

create table exercises (
  id bigint generated always as identity primary key,
  owner_id uuid references users (id) on delete cascade, -- null = an exercise of the app
  code text not null, -- the id it has in the app: 'Barbell_Squat', 'own_1798473600000'
  name text not null,
  equipment text not null,
  primary_muscles text[] not null, -- a list: '{chest,triceps}'
  secondary_muscles text[] not null default '{}',
  is_timed boolean not null default false, -- true = counted in seconds, not in reps
  is_deleted boolean not null default false, -- old workouts still need its name
  unique nulls not distinct (code, owner_id)
);

create table plan_exercises (
  user_id uuid not null default auth.uid() references users (id) on delete cascade,
  day smallint not null check (day between 0 and 6), -- 0 = Monday ... 6 = Sunday
  position smallint not null, -- the order in that day: 1, 2, 3...
  exercise_id bigint not null references exercises (id),
  sets integer not null check (sets >= 1),
  reps integer not null check (reps >= 1), -- seconds, if the exercise is timed
  primary key (user_id, day, exercise_id)
);

create table workout_sets (
  user_id uuid not null default auth.uid() references users (id) on delete cascade,
  date date not null,
  exercise_id bigint not null references exercises (id),
  set_number integer not null check (set_number >= 1),
  weight numeric not null check (weight >= 0), -- kg
  reps integer not null check (reps >= 1), -- seconds, if the exercise is timed
  primary key (user_id, date, exercise_id, set_number)
);

-- To find the lines of an exercise quickly
create index on exercises (owner_id);
create index on plan_exercises (exercise_id);
create index on workout_sets (exercise_id);

-- ---------- Who can do what ----------
-- grant: what each role can try to do. "authenticated" = signed in, "anon" = signed out.
-- policy: which lines. auth.uid() is the id of who is asking, and nobody can fake it.
-- In the SQL Editor you are the owner of the database, so you see every line.

grant select on users to authenticated;
grant select, insert, update on exercises to authenticated;
grant select on exercises to anon; -- get_exercises, and .github/workflows/keep-awake.yml
grant select, insert, delete on plan_exercises to authenticated;
grant select, insert, update, delete on workout_sets to authenticated;

alter table users enable row level security;
alter table exercises enable row level security;
alter table plan_exercises enable row level security;
alter table workout_sets enable row level security;

create policy "your account" on users
  for select to authenticated using (id = (select auth.uid()));

create policy "exercises of the app" on exercises
  for select to anon, authenticated using (owner_id is null);
create policy "your exercises" on exercises
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "your plan" on plan_exercises
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "your sets" on workout_sets
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- The notices between your devices ("something changed"): only in your own channel
create policy "hear your devices" on realtime.messages
  for select to authenticated
  using ((select realtime.topic()) = 'user:' || (select auth.uid()));
create policy "tell your devices" on realtime.messages
  for insert to authenticated
  with check ((select realtime.topic()) = 'user:' || (select auth.uid()));

commit;
