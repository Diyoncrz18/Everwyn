-- Bills and subscriptions that repeat every month or year. Paying one records
-- an expense in Keuangan and moves its due date on by one period.
create table public.bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  amount numeric(14, 2) not null check (amount > 0),
  category text not null default 'Tagihan' check (char_length(btrim(category)) between 1 and 60),
  repeat text not null default 'monthly' check (repeat in ('monthly', 'yearly')),
  -- The day it falls on, kept so a bill on the 31st returns to the 31st after February.
  due_day smallint not null check (due_day between 1 and 31),
  next_due_on date not null,
  active boolean not null default true,
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Lets a transaction point only to its owner's bills, as with projects.
  unique (user_id, id)
);

create index on public.bills (user_id, next_due_on);

alter table public.bills enable row level security;

create policy "Users manage their own bills" on public.bills
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.bills from anon;
grant select, insert, update, delete on public.bills to authenticated;

alter table public.transactions
  add column bill_id uuid,
  add foreign key (user_id, bill_id)
    references public.bills (user_id, id)
    on delete set null (bill_id);

create index on public.transactions (user_id, bill_id);

-- Records one payment and returns the next due date, in one transaction.
create function public.pay_bill(target uuid, paid_amount numeric, paid_on date)
returns date
language plpgsql security invoker set search_path = ''
as $$
declare
  bill public.bills;
  next_month date;
  last_day int;
  next_due date;
begin
  select * into bill from public.bills where id = target for update;
  if not found then
    raise exception 'Tagihan tidak ditemukan.' using errcode = 'P0002';
  end if;
  if not bill.active then
    raise exception 'Tagihan ini sudah dihentikan.' using errcode = 'P0001';
  end if;

  insert into public.transactions (type, amount, category, note, occurred_on, bill_id)
  values ('expense', paid_amount, bill.category, bill.name, paid_on, bill.id);

  next_month := (date_trunc('month', bill.next_due_on)
    + case bill.repeat when 'yearly' then interval '1 year' else interval '1 month' end)::date;
  last_day := extract(day from next_month + interval '1 month' - interval '1 day')::int;
  next_due := next_month + (least(bill.due_day, last_day) - 1);

  update public.bills set next_due_on = next_due, updated_at = now() where id = bill.id;
  return next_due;
end;
$$;

revoke all on function public.pay_bill from public, anon;
grant execute on function public.pay_bill to authenticated;
