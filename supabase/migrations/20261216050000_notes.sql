create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default '',
  content text not null default '',
  color text not null default 'gray' check (color in ('gray', 'amber', 'rose', 'teal', 'blue')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.notes (user_id, updated_at);

alter table public.notes enable row level security;

create policy "Users manage their own notes" on public.notes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.notes from anon;
grant select, insert, update, delete on public.notes to authenticated;
