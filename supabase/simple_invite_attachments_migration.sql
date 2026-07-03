alter table public.simple_daily_entries
add column if not exists attachment_url text;

alter table public.simple_checkups
add column if not exists report_url text;
