create table public.meeting_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  color text not null check (color ~ '^#[0-9a-f]{6}$'),
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

alter table public.meeting_categories enable row level security;

create policy "Users manage their own meeting categories" on public.meeting_categories
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.meeting_categories from anon;
grant select, insert, update, delete on public.meeting_categories to authenticated;

-- The key includes user_id so a meeting can only use its owner's categories.
alter table public.meetings
  add column category_id uuid,
  add foreign key (user_id, category_id)
    references public.meeting_categories (user_id, id)
    on delete set null (category_id);

create index on public.meetings (user_id, category_id);
