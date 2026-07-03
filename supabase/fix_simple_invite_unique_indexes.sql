drop index if exists public.simple_daily_entries_unique_owner_idx;

create unique index if not exists simple_daily_entries_unique_shared_idx
on public.simple_daily_entries (family_id, entry_date)
where owner_role is null;

create unique index if not exists simple_daily_entries_unique_private_idx
on public.simple_daily_entries (family_id, entry_date, owner_role)
where owner_role is not null;
