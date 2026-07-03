create extension if not exists pgcrypto;

do $$
begin
  create type simple_member_role as enum ('mother', 'father');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type simple_visibility as enum ('shared', 'private');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.simple_families (
  id uuid primary key default gen_random_uuid(),
  name text not null default '我们的等待',
  invite_code text not null unique,
  baby_name text,
  due_date date,
  daily_reminder_time time default '20:30',
  letter text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.simple_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.simple_families(id) on delete cascade,
  role simple_member_role not null,
  display_name text,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  unique (family_id, role)
);

create table if not exists public.simple_daily_entries (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.simple_families(id) on delete cascade,
  entry_date date not null,
  body text[] not null default '{}',
  mood text[] not null default '{}',
  breakfast text,
  lunch text,
  dinner text,
  cravings text,
  mother_note text,
  father_note text,
  attachment_url text,
  visibility simple_visibility not null default 'shared',
  owner_role simple_member_role,
  updated_by simple_member_role not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.simple_checkups (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.simple_families(id) on delete cascade,
  checkup_date date not null,
  hospital text,
  item text not null,
  next_date date,
  note text,
  report_url text,
  updated_by simple_member_role not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.simple_tasks (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.simple_families(id) on delete cascade,
  title text not null,
  due_date date,
  materials text,
  done boolean not null default false,
  updated_by simple_member_role not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists simple_daily_entries_family_date_idx
on public.simple_daily_entries (family_id, entry_date desc);

create unique index if not exists simple_daily_entries_unique_shared_idx
on public.simple_daily_entries (family_id, entry_date)
where owner_role is null;

create unique index if not exists simple_daily_entries_unique_private_idx
on public.simple_daily_entries (family_id, entry_date, owner_role)
where owner_role is not null;

create index if not exists simple_checkups_family_date_idx
on public.simple_checkups (family_id, checkup_date desc);

create index if not exists simple_tasks_family_due_idx
on public.simple_tasks (family_id, due_date asc);

insert into public.simple_families (name, invite_code)
values ('我们的等待', 'XIAO2026')
on conflict (invite_code) do nothing;
