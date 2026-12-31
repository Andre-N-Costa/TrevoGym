-- Queries.sql: examples to see the data, in the SQL Editor of Supabase.
-- Select one with the mouse and press Ctrl + Enter: only that one runs.

-- All the accounts
select * from users; -- username is null while that person does not choose one

-- The last sets of everybody, with names in place of ids
select users.email, workout_sets.date, exercises.name, set_number, weight, reps
from workout_sets
join users on users.id = user_id
join exercises on exercises.id = exercise_id
order by workout_sets.date desc, exercises.name, set_number
limit 100;

-- The plan of the week of one person
select day, position, exercises.name, sets, reps
from plan_exercises
join users on users.id = user_id
join exercises on exercises.id = exercise_id
where users.email = 'write the email here'
order by day, position;

-- The record of each exercise, for each person
select users.email, exercises.name, max(weight) as max_weight, count(*) as sets
from workout_sets
join users on users.id = user_id
join exercises on exercises.id = exercise_id
group by users.email, exercises.name
order by users.email, max_weight desc;

-- Volume (weight x reps) of each week. date_trunc gives the Monday of that week.
select users.email, date_trunc('week', date)::date as week, sum(weight * reps) as volume
from workout_sets
join users on users.id = user_id
group by users.email, week
order by week desc;

-- The exercises of the app that work the chest the most
select name, equipment, secondary_muscles
from exercises
where owner_id is null and 'chest' = any (primary_muscles)
order by name;

-- The exercises that people created
select users.email, exercises.*
from exercises
join users on users.id = owner_id;

-- Who is a friend of whom, and the requests without an answer (is_accepted = false)
select sender.email as sent_by, receiver.email as sent_to, is_accepted, friendships.created_at
from friendships
join users as sender on sender.id = from_id
join users as receiver on receiver.id = to_id
order by friendships.created_at desc;

-- ---------- The exercises of the app ----------
-- The phones get what you change here the next time the app is opened, with internet.

-- Add one. "code" must be new and never changes: the plans and the workouts use it.
--   equipment   bands, barbell, body_only, cable, dumbbell, e-z_curl_bar, exercise_ball,
--               foam_roll, kettlebells, machine, medicine_ball, other
--   muscles     abdominals, abductors, adductors, biceps, calves, chest, forearms, glutes,
--               hamstrings, lats, lower_back, middle_back, neck, quadriceps, shoulders,
--               traps, triceps
-- Counted in seconds: add is_timed to the first list, and true to the second.
insert into exercises (code, name, equipment, primary_muscles, secondary_muscles)
values ('My_New_Exercise', 'My New Exercise', 'machine', '{chest}', '{shoulders,triceps}');

-- Change the name of one
update exercises set name = 'Another Name'
where code = 'My_New_Exercise' and owner_id is null;

-- Take one out of the search. Never with "delete": old workouts still need its name.
update exercises set is_deleted = true
where code = 'My_New_Exercise' and owner_id is null;
