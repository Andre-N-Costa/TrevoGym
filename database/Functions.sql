-- Functions.sql: what the app asks the database to do. Run it after Tables.sql, and
-- again every time it changes ("or replace" puts the new one in the place of the old).
--
--   get_exercises(...)     gives the exercises of the app, also without an account
--   get_my_data()          gives everything of the account, in the shape the app uses
--   get_data_of(person)    the same for any person: Friends.sql uses it too
--   save_my_data(changes)  saves what changed, all or nothing
--   delete_my_account()    deletes the account and, by "cascade", everything it has
--
-- The rules of Tables.sql also apply inside the first four: nobody gets the data of others.

begin;

-- ---------- A new account ----------

-- When Supabase creates an account, it also gets its line in "users"
create or replace function add_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users (id, email) values (new.id, new.email);
  return new;
end $$;

create or replace trigger on_account_created
  after insert on auth.users for each row execute function add_user();

-- ---------- Reading ----------

-- The exercises of the app, with a version: md5 makes a short text out of the whole list,
-- so any change gives another one. If the phone already has this version, it gives null.
create or replace function get_exercises(known_version text) returns jsonb
language sql stable set search_path = public as $$
  with list as (
    select jsonb_agg(jsonb_build_object(
      'id', code, 'name', name, 'equipment', equipment,
      'primaryMuscles', primary_muscles, 'secondaryMuscles', secondary_muscles,
      'isTimed', is_timed, 'isDeleted', is_deleted
    ) order by name, id) as exercises
    from exercises where owner_id is null
  )
  select jsonb_build_object('version', md5(exercises::text), 'exercises', exercises)
  from list where md5(exercises::text) <> known_version;
$$;

-- Everything of one person, or null if there is no such account. The rules of Tables.sql
-- still apply: when the app asks, it only works for who is asking.
create or replace function get_data_of(person_id uuid) returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object(
    'own_exercises', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', code, 'isOwn', true, 'name', name, 'equipment', equipment,
        'primaryMuscles', primary_muscles, 'secondaryMuscles', secondary_muscles,
        'isTimed', is_timed, 'isDeleted', is_deleted
      ) order by id), '[]')
      from exercises where owner_id = person_id
    ),
    'plan_exercises', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'day', day, 'exerciseId', code, 'sets', sets, 'reps', reps
      ) order by day, position), '[]')
      from plan_exercises join exercises on exercises.id = exercise_id
      where user_id = person_id
    ),
    'workout_sets', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'date', date, 'exerciseId', code, 'set', set_number, 'weight', weight, 'reps', reps
      ) order by date, code, set_number), '[]')
      from workout_sets join exercises on exercises.id = exercise_id
      where user_id = person_id
    )
  )
  from users where id = person_id;
$$;

create or replace function get_my_data() returns jsonb
language sql stable set search_path = public as $$
  select get_data_of(auth.uid());
$$;

-- ---------- Saving ----------

-- 'Barbell_Squat' -> its id in "exercises". An unknown one gives null, and then nothing
-- is saved, because exercise_id cannot be null.
create or replace function get_exercise_id(exercise_code text) returns bigint
language sql stable set search_path = public as $$
  select id from exercises
  where code = exercise_code and (owner_id is null or owner_id = auth.uid());
$$;

-- changes = {
--   own_exercises: [an exercise],              new or changed
--   plan_days:     [{ day, exercises: [] }],   the whole day, in order
--   saved_sets:    [a set],                    new or changed
--   removed_sets:  [a set]
-- }
-- "on conflict ... do update": if the line already exists, it is changed.
create or replace function save_my_data(changes jsonb) returns void
language sql set search_path = public as $$
  insert into exercises (
    owner_id, code, name, equipment,
    primary_muscles, secondary_muscles, is_timed, is_deleted
  )
  select
    auth.uid(), id, name, equipment,
    "primaryMuscles", "secondaryMuscles",
    coalesce("isTimed", false), coalesce("isDeleted", false)
  from jsonb_to_recordset(changes -> 'own_exercises') as item (
    id text, name text, equipment text, "primaryMuscles" text[], "secondaryMuscles" text[],
    "isTimed" boolean, "isDeleted" boolean
  )
  on conflict (code, owner_id) do update set
    name = excluded.name,
    equipment = excluded.equipment,
    primary_muscles = excluded.primary_muscles,
    secondary_muscles = excluded.secondary_muscles,
    is_timed = excluded.is_timed,
    is_deleted = excluded.is_deleted;

  delete from plan_exercises
  using jsonb_to_recordset(changes -> 'plan_days') as plan_day (day smallint)
  where user_id = auth.uid() and plan_exercises.day = plan_day.day;

  insert into plan_exercises (day, position, exercise_id, sets, reps)
  select
    plan_day.day, position, get_exercise_id(item ->> 'exerciseId'),
    (item ->> 'sets')::integer, (item ->> 'reps')::integer
  from jsonb_to_recordset(changes -> 'plan_days') as plan_day (day smallint, exercises jsonb),
    jsonb_array_elements(exercises) with ordinality as list (item, position);

  delete from workout_sets
  using jsonb_to_recordset(changes -> 'removed_sets') as item (
    date date, "exerciseId" text, set integer
  )
  where user_id = auth.uid()
    and workout_sets.date = item.date
    and exercise_id = get_exercise_id(item."exerciseId")
    and set_number = item.set;

  insert into workout_sets (date, exercise_id, set_number, weight, reps)
  select date, get_exercise_id("exerciseId"), set, weight, reps
  from jsonb_to_recordset(changes -> 'saved_sets') as item (
    date date, "exerciseId" text, set integer, weight numeric, reps integer
  )
  on conflict (user_id, date, exercise_id, set_number) do update set
    weight = excluded.weight,
    reps = excluded.reps;
$$;

-- ---------- Deleting the account ----------

-- "security definer": runs with the rights of the owner of the database, because nobody
-- else can change auth.users. It only deletes the account of who is asking.
create or replace function delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;

-- ---------- Who can use them: signed in, and get_exercises also signed out ----------

revoke execute
  on function add_user, get_exercises, get_data_of, get_my_data, get_exercise_id,
    save_my_data, delete_my_account
  from public, anon, authenticated;
grant execute on function get_exercises to anon, authenticated;
grant execute
  on function get_data_of, get_my_data, get_exercise_id, save_my_data, delete_my_account
  to authenticated;

commit;
