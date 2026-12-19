-- Clients the user works for. A project can belong to one client, and what a
-- client paid is read from the income of their projects in Keuangan.
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80),
  -- Optional fields are null when left empty, never ''.
  company text check (length(btrim(company)) between 1 and 80),
  email text check (length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (
    length(phone) <= 30
    and phone ~ '^\+?[0-9 ()-]+$'
    and length(regexp_replace(phone, '[^0-9]', '', 'g')) between 6 and 15
  ),
  notes text check (length(btrim(notes)) between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- The keys include user_id so a project can only point to its owner's clients.
  unique (user_id, id)
);

create index on public.clients (user_id, name);

alter table public.projects
  add column client_id uuid,
  add foreign key (user_id, client_id)
    references public.clients (user_id, id)
    on delete set null (client_id);

create index on public.projects (user_id, client_id);

alter table public.clients enable row level security;

create policy "Users manage their own clients" on public.clients
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Supabase grants every table to anon and authenticated by default, so both
-- are revoked before the grant below.
revoke all on public.clients from anon, authenticated;
grant select, insert, update, delete on public.clients to authenticated;
