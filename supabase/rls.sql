alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.pregnancy_profiles enable row level security;
alter table public.daily_entries enable row level security;
alter table public.checkups enable row level security;
alter table public.tasks enable row level security;
alter table public.attachments enable row level security;
alter table public.invitations enable row level security;

create or replace function public.is_family_member(target_family_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.family_members
    where family_id = target_family_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.is_family_owner(target_family_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.family_members
    where family_id = target_family_id
      and user_id = auth.uid()
      and role = 'owner'
  );
$$;

create or replace function public.can_read_visibility(target_visibility record_visibility, author_id uuid)
returns boolean
language sql
stable
as $$
  select target_visibility = 'shared'
    or author_id = auth.uid();
$$;

create policy "families read by members"
on public.families for select
using (public.is_family_member(id));

create policy "families created by user"
on public.families for insert
with check (created_by = auth.uid());

create policy "families updated by owners"
on public.families for update
using (public.is_family_owner(id));

create policy "family members read by members"
on public.family_members for select
using (public.is_family_member(family_id));

create policy "family members inserted by owners"
on public.family_members for insert
with check (public.is_family_owner(family_id) or user_id = auth.uid());

create policy "family members updated by owners"
on public.family_members for update
using (public.is_family_owner(family_id));

create policy "profiles read by members"
on public.pregnancy_profiles for select
using (public.is_family_member(family_id));

create policy "profiles inserted by members"
on public.pregnancy_profiles for insert
with check (public.is_family_member(family_id));

create policy "profiles updated by members"
on public.pregnancy_profiles for update
using (public.is_family_member(family_id));

create policy "daily entries read by members"
on public.daily_entries for select
using (
  public.is_family_member(family_id)
  and public.can_read_visibility(visibility, created_by)
);

create policy "daily entries inserted by members"
on public.daily_entries for insert
with check (public.is_family_member(family_id) and created_by = auth.uid());

create policy "daily entries updated by author"
on public.daily_entries for update
using (created_by = auth.uid());

create policy "daily entries deleted by author"
on public.daily_entries for delete
using (created_by = auth.uid());

create policy "checkups read by members"
on public.checkups for select
using (
  public.is_family_member(family_id)
  and public.can_read_visibility(visibility, created_by)
);

create policy "checkups inserted by members"
on public.checkups for insert
with check (public.is_family_member(family_id) and created_by = auth.uid());

create policy "checkups updated by author"
on public.checkups for update
using (created_by = auth.uid());

create policy "checkups deleted by author"
on public.checkups for delete
using (created_by = auth.uid());

create policy "tasks read by members"
on public.tasks for select
using (
  public.is_family_member(family_id)
  and public.can_read_visibility(visibility, created_by)
);

create policy "tasks inserted by members"
on public.tasks for insert
with check (public.is_family_member(family_id) and created_by = auth.uid());

create policy "tasks updated by author"
on public.tasks for update
using (created_by = auth.uid());

create policy "tasks deleted by author"
on public.tasks for delete
using (created_by = auth.uid());

create policy "attachments read by members"
on public.attachments for select
using (public.is_family_member(family_id));

create policy "attachments inserted by members"
on public.attachments for insert
with check (public.is_family_member(family_id) and created_by = auth.uid());

create policy "attachments deleted by author"
on public.attachments for delete
using (created_by = auth.uid());

create policy "invitations read by owners"
on public.invitations for select
using (public.is_family_owner(family_id) or accepted_by = auth.uid());

create policy "invitations inserted by owners"
on public.invitations for insert
with check (public.is_family_owner(family_id) and created_by = auth.uid());

create policy "invitations updated by invited user"
on public.invitations for update
using (accepted_by is null or accepted_by = auth.uid());
