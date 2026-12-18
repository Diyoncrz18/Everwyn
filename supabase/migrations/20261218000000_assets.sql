-- Things a person owns and what they are worth, in rupiah like transactions.
create table public.assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (name <> '' and char_length(name) <= 120),
  category text not null default 'other'
    check (category in ('electronics', 'vehicle', 'property', 'investment', 'jewelry', 'other')),
  status text not null default 'owned' check (status in ('owned', 'sold', 'gone')),
  purchased_on date,
  purchase_price numeric(14, 2) check (purchase_price >= 0),
  current_value numeric(14, 2) check (current_value >= 0),
  warranty_until date,
  location text check (char_length(location) <= 200),
  notes text check (char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.assets (user_id, status);

alter table public.assets enable row level security;

create policy "Users manage their own assets" on public.assets
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.assets from anon;
grant select, insert, update, delete on public.assets to authenticated;
