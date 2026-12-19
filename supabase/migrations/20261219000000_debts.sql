-- Money people owe each other. Utang (payable) is what the user owes,
-- piutang (receivable) is what others owe the user. Either is paid off in
-- installments until nothing is left.
create table public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('payable', 'receivable')),
  person text not null check (char_length(btrim(person)) between 1 and 80),
  amount numeric(14, 2) not null check (amount > 0),
  started_on date not null default current_date,
  due_on date check (due_on >= started_on),
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Lets a payment point only to its owner's debts.
  unique (user_id, id)
);

create index on public.debts (user_id, due_on);

create table public.debt_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  debt_id uuid not null,
  amount numeric(14, 2) not null check (amount > 0),
  paid_on date not null,
  note text check (char_length(note) <= 200),
  created_at timestamptz not null default now(),
  foreign key (user_id, debt_id) references public.debts (user_id, id) on delete cascade
);

create index on public.debt_payments (user_id, debt_id);

alter table public.debts enable row level security;
alter table public.debt_payments enable row level security;

create policy "Users manage their own debts" on public.debts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their own debt payments" on public.debt_payments
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Supabase grants every table to anon and authenticated by default, UPDATE
-- included, so both are revoked before the grants below.
revoke all on public.debts, public.debt_payments from anon, authenticated;
grant select, insert, update, delete on public.debts to authenticated;
-- A wrong payment is deleted and entered again, never edited.
grant select, insert, delete on public.debt_payments to authenticated;

-- Payments never add up to more than the debt, and never come before it.
create function public.check_debt_payment()
returns trigger
language plpgsql security invoker set search_path = ''
as $$
declare
  total numeric;
  started date;
  paid numeric;
begin
  -- Locking the debt checks two payments made at once one after the other.
  select amount, started_on into total, started
    from public.debts
    where id = new.debt_id and user_id = new.user_id
    for update;
  if not found then
    return new; -- the foreign key refuses it
  end if;
  if new.paid_on < started then
    raise exception 'Tanggal bayar tidak boleh sebelum tanggal pinjam.' using errcode = 'P0001';
  end if;
  select coalesce(sum(amount), 0) into paid
    from public.debt_payments
    where debt_id = new.debt_id;
  if paid + new.amount > total then
    raise exception 'Jumlahnya lebih dari sisa.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger debt_payments_within_debt
  before insert on public.debt_payments
  for each row execute function public.check_debt_payment();

-- A debt cannot become smaller than what is already paid, or start after its
-- first payment.
create function public.check_debt_change()
returns trigger
language plpgsql security invoker set search_path = ''
as $$
declare
  paid numeric;
  first_paid date;
begin
  select coalesce(sum(amount), 0), min(paid_on) into paid, first_paid
    from public.debt_payments
    where debt_id = new.id;
  if new.amount < paid then
    raise exception 'Jumlahnya kurang dari yang sudah dibayar.' using errcode = 'P0001';
  end if;
  if new.started_on > first_paid then
    raise exception 'Tanggal pinjam tidak boleh setelah tanggal cicilan pertama.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger debts_cover_payments
  before update of amount, started_on on public.debts
  for each row when (new.amount < old.amount or new.started_on > old.started_on)
  execute function public.check_debt_change();

-- Records a payment only while the debt still has what the form showed left.
-- The lock makes two tabs that press Simpan at once take turns, so the second
-- sees the first payment and is refused instead of recording it again.
create function public.add_debt_payment(
  target uuid, paid_amount numeric, paid_on date, note text, expected_left numeric
)
returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  total numeric;
  paid numeric;
  payment uuid;
begin
  select amount into total from public.debts where id = target for update;
  if not found then
    raise exception 'Catatan ini sudah dihapus. Muat ulang halaman.' using errcode = 'P0001';
  end if;
  select coalesce(sum(amount), 0) into paid
    from public.debt_payments
    where debt_id = target;
  if total - paid is distinct from expected_left then
    raise exception 'Sisa sudah berubah. Muat ulang halaman.' using errcode = 'P0001';
  end if;
  -- The trigger still refuses a payment over what is left or before the debt.
  insert into public.debt_payments (debt_id, amount, paid_on, note)
    values (target, paid_amount, add_debt_payment.paid_on, nullif(add_debt_payment.note, ''))
    returning id into payment;
  return payment;
end;
$$;

revoke all on function public.add_debt_payment from public, anon;
grant execute on function public.add_debt_payment to authenticated;
