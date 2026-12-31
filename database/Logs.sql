-- Logs.sql: a limit to the emails with logs, because anybody can ask for one. Run it once.
-- Who sends them is SendLogs.js, and only it can use what is here.

begin;

create table if not exists log_emails (sent_at timestamptz not null default now());
alter table log_emails enable row level security;
revoke all on log_emails from anon, authenticated;

-- true = one more can be sent: at most 20 in 24 hours, from everybody together
create or replace function allow_log_email() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  lock table log_emails in exclusive mode; -- two at the same time: one waits for the other
  delete from log_emails where sent_at < now() - interval '1 day';
  if (select count(*) from log_emails) >= 20 then return false; end if;
  insert into log_emails default values;
  return true;
end $$;

revoke execute on function allow_log_email from public, anon, authenticated;
grant execute on function allow_log_email to service_role;

commit;
