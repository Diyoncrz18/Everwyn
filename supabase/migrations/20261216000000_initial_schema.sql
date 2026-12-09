create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  amount numeric(14, 2) not null check (amount > 0),
  category text,
  note text,
  occurred_on date not null,
  created_at timestamptz not null default now()
);

create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  location text,
  notes text,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  status text not null default 'active' check (status in ('planned', 'active', 'on_hold', 'done')),
  due_date date,
  created_at timestamptz not null default now()
);

create index on public.transactions (user_id, occurred_on);
create index on public.meetings (user_id, starts_at);
create index on public.projects (user_id);

alter table public.transactions enable row level security;
alter table public.meetings enable row level security;
alter table public.projects enable row level security;

create policy "Users manage their own transactions" on public.transactions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their own meetings" on public.meetings
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their own projects" on public.projects
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.transactions, public.meetings, public.projects from anon;
grant select, insert, update, delete
  on public.transactions, public.meetings, public.projects to authenticated;

create view public.daily_cashflow with (security_invoker = true) as
select
  user_id,
  occurred_on,
  coalesce(sum(amount) filter (where type = 'income'), 0) as income,
  coalesce(sum(amount) filter (where type = 'expense'), 0) as expense,
  count(*) as transaction_count
from public.transactions
group by user_id, occurred_on;

revoke all on public.daily_cashflow from anon, authenticated;
grant select on public.daily_cashflow to authenticated;
