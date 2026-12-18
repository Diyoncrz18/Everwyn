-- A monthly spending limit for one expense category, the same every month.
-- Categories are free text on transactions, so they match ignoring case and outer spaces.
create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category text not null check (
    char_length(btrim(category)) between 1 and 60
    and lower(btrim(category)) <> 'tanpa kategori'
  ),
  amount numeric(14, 2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index budgets_user_category_key
  on public.budgets (user_id, lower(btrim(category)));

alter table public.budgets enable row level security;

create policy "Users manage their own budgets" on public.budgets
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.budgets from anon;
grant select, insert, update, delete on public.budgets to authenticated;
