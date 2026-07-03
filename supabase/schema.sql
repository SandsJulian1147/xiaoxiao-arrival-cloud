create extension if not exists pgcrypto;

create type member_role as enum ('owner', 'parent', 'viewer');
create type record_visibility as enum ('shared', 'private', 'mother_private');

create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null default '我们的等待',
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.family_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role member_role not null default 'parent',
  display_name text,
  relation text,
  joined_at timestamptz not null default now(),
  unique (family_id, user_id)
);

create table public.pregnancy_profiles (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null unique references public.families(id) on delete cascade,
  baby_name text,
  due_date date,
  daily_reminder_time time default '20:30',
  letter text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.daily_entries (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  entry_date date not null,
  body text[] not null default '{}',
  mood text[] not null default '{}',
  breakfast text,
  lunch text,
  dinner text,
  cravings text,
  mother_note text,
  father_note text,
  visibility record_visibility not null default 'shared',
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (family_id, entry_date, created_by)
);

create table public.checkups (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  checkup_date date not null,
  hospital text,
  item text not null,
  next_date date,
  note text,
  visibility record_visibility not null default 'shared',
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  title text not null,
  due_date date,
  materials text,
  done boolean not null default false,
  visibility record_visibility not null default 'shared',
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  owner_table text not null,
  owner_id uuid not null,
  file_path text not null,
  file_type text,
  caption text,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  token text not null unique default encode(gen_random_bytes(24), 'hex'),
  invited_role member_role not null default 'parent',
  created_by uuid not null references auth.users(id) on delete cascade,
  accepted_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);

create index daily_entries_family_date_idx on public.daily_entries (family_id, entry_date desc);
create index checkups_family_date_idx on public.checkups (family_id, checkup_date desc);
create index tasks_family_due_idx on public.tasks (family_id, due_date asc);
create index attachments_owner_idx on public.attachments (owner_table, owner_id);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger families_touch_updated_at
before update on public.families
for each row execute function public.touch_updated_at();

create trigger pregnancy_profiles_touch_updated_at
before update on public.pregnancy_profiles
for each row execute function public.touch_updated_at();

create trigger daily_entries_touch_updated_at
before update on public.daily_entries
for each row execute function public.touch_updated_at();

create trigger checkups_touch_updated_at
before update on public.checkups
for each row execute function public.touch_updated_at();

create trigger tasks_touch_updated_at
before update on public.tasks
for each row execute function public.touch_updated_at();
