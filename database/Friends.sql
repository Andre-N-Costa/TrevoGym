-- Friends.sql: who is a friend of whom. Run it after Functions.sql, and again every time
-- it changes: the friends that already exist stay.
--
-- To send a request you need the username of that person, which each one chooses.
--
--   set_username(name)     chooses your username, or changes it
--   get_friends()          your username, your friends, and the requests sent and received
--   add_friend(name)       sends a request, or accepts the one that person sent you
--   accept_friend(id)      accepts a request
--   remove_friend(id)      removes a friend, refuses a request, or takes back yours
--   get_friend_data(id)    the workouts and the plan of a friend
--
-- Nobody can read or change the table directly, only with these functions. They are
-- "security definer" (the rights of the owner of the database) because they need the line of
-- the other person in users, so each one only touches friendships of auth.uid(): who asks.

begin;

-- The username of each account, or null while that person does not choose one.
-- "Trevo" and "trevo" are the same name: only one person can have it.
alter table users add column if not exists username text
  check (username ~ '^[A-Za-z0-9_.]{3,20}$');
create unique index if not exists users_username on users (lower(username));

-- An older version of this file had a code in place of the username
alter table users drop column if exists friend_code;
drop function if exists make_friend_code();

-- One line for each two people
create table if not exists friendships (
  from_id uuid not null references users (id) on delete cascade, -- who sent the request
  to_id uuid not null references users (id) on delete cascade,
  is_accepted boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (from_id, to_id),
  check (from_id <> to_id)
);
-- A to B and B to A are the same two people
create unique index if not exists friendships_pair
  on friendships (least(from_id, to_id), greatest(from_id, to_id));
create index if not exists friendships_to on friendships (to_id);

alter table friendships enable row level security;
revoke all on friendships from anon, authenticated;

-- Gives 'saved', 'taken' (another person has it) or 'invalid'
create or replace function set_username(new_name text) returns text
language plpgsql security definer set search_path = public as $$
begin
  update users set username = trim(new_name) where id = auth.uid();
  return 'saved';
exception
  when unique_violation then return 'taken';
  when check_violation then return 'invalid';
end $$;

-- Gives { username: yours, friends: [{ id, username, state }] }. The state is
-- 'friend', 'received' (waits for your answer) or 'sent' (waits for the other one).
create or replace function get_friends() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'username', (select username from users where id = auth.uid()),
    'friends', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', users.id,
        'username', users.username,
        'state', case
          when is_accepted then 'friend'
          when to_id = auth.uid() then 'received'
          else 'sent'
        end
      ) order by lower(users.username)), '[]')
      from friendships
      join users on users.id = case when from_id = auth.uid() then to_id else from_id end
      where auth.uid() in (from_id, to_id)
    )
  );
$$;

-- Gives 'sent', 'friend' (that person had already asked you), 'yourself' or 'not_found'.
drop function if exists add_friend(text); -- or its argument could not have another name
create function add_friend(friend_name text) returns text
language plpgsql security definer set search_path = public as $$
declare
  friend_id uuid;
begin
  select id into friend_id from users
  where lower(username) = lower(trim(friend_name));
  if friend_id is null then return 'not_found'; end if;
  if friend_id = auth.uid() then return 'yourself'; end if;

  perform accept_friend(friend_id);
  insert into friendships (from_id, to_id) values (auth.uid(), friend_id)
  on conflict do nothing; -- there is already a line for these two

  return (
    select case when is_accepted then 'friend' else 'sent' end from friendships
    where (from_id, to_id) in ((auth.uid(), friend_id), (friend_id, auth.uid()))
  );
end $$;

-- Only the one who received the request can accept it
create or replace function accept_friend(friend_id uuid) returns void
language sql security definer set search_path = public as $$
  update friendships set is_accepted = true
  where from_id = friend_id and to_id = auth.uid();
$$;

create or replace function remove_friend(friend_id uuid) returns void
language sql security definer set search_path = public as $$
  delete from friendships
  where (from_id, to_id) in ((auth.uid(), friend_id), (friend_id, auth.uid()));
$$;

-- What your friends see of you: your workouts, your plan, and the exercises you created.
-- Never your email. null = you are not friends (or not yet).
create or replace function get_friend_data(friend_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select get_data_of(friend_id)
  from friendships
  where is_accepted
    and (from_id, to_id) in ((auth.uid(), friend_id), (friend_id, auth.uid()));
$$;

-- ---------- Who can use them: only who is signed in ----------

revoke execute
  on function set_username, get_friends, add_friend, accept_friend, remove_friend,
    get_friend_data
  from public, anon, authenticated;
grant execute
  on function set_username, get_friends, add_friend, accept_friend, remove_friend,
    get_friend_data
  to authenticated;

commit;
