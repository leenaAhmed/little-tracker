-- A friendly "come and look" once a day, at a time that changes.
alter table public.reminders add column checkin boolean not null default true;
-- Whoever turned both reminders off wants quiet.
update public.reminders set checkin = false where nudge_at is null and night_at is null;
