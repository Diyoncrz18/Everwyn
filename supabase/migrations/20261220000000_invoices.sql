-- Invoices the user sends to clients. Paying one records its total as income
-- in Keuangan, linked to the invoice and to its project.

-- Items are only ever read with their invoice, so they live in one jsonb
-- array: [{"description": "...", "quantity": 2, "unit_price": 1500000}].
-- Quantities are whole numbers and prices are whole rupiah.
create function public.invoice_items_valid(items jsonb)
returns boolean
language sql immutable set search_path = ''
as $$
  select case
    when jsonb_typeof(items) is distinct from 'array' then false
    when jsonb_array_length(items) not between 1 and 50 then false
    else not exists (
      select 1 from jsonb_array_elements(items) as e (item)
      where case
        when jsonb_typeof(item) <> 'object' then true
        when jsonb_typeof(item -> 'description') is distinct from 'string'
          or jsonb_typeof(item -> 'quantity') is distinct from 'number'
          or jsonb_typeof(item -> 'unit_price') is distinct from 'number' then true
        else length(btrim(item ->> 'description')) not between 1 and 200
          or (item ->> 'quantity')::numeric not between 1 and 9999
          or (item ->> 'quantity')::numeric % 1 <> 0
          or (item ->> 'unit_price')::numeric not between 0 and 999999999999
          or (item ->> 'unit_price')::numeric % 1 <> 0
      end
    )
  end
$$;

-- Null for items that are not valid, so the check below refuses them.
create function public.invoice_subtotal(items jsonb)
returns numeric
language sql immutable set search_path = ''
as $$
  select case when public.invoice_items_valid(items) then (
    select sum((item ->> 'quantity')::numeric * (item ->> 'unit_price')::numeric)
    from jsonb_array_elements(items) as e (item)
  ) end
$$;

-- Tax is a whole percent of the subtotal after the discount, rounded to whole
-- rupiah with halves going up. src/lib/invoices.ts computes the same.
create function public.invoice_total(items jsonb, discount numeric, tax_rate smallint)
returns numeric
language sql immutable set search_path = ''
as $$
  select base + round(base * tax_rate / 100)
  from (select public.invoice_subtotal(items) - discount as base) as t
$$;

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id uuid not null,
  project_id uuid,
  number text not null check (length(btrim(number)) between 1 and 30),
  issued_on date not null default current_date,
  due_on date not null,
  items jsonb not null check (public.invoice_items_valid(items)),
  discount numeric(14, 2) not null default 0 check (discount >= 0 and discount % 1 = 0),
  tax_rate smallint not null default 0 check (tax_rate between 0 and 100),
  notes text check (length(btrim(notes)) between 1 and 1000),
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid')),
  paid_on date,
  subtotal numeric(14, 2) generated always as (public.invoice_subtotal(items)) stored,
  total numeric(14, 2) generated always as (public.invoice_total(items, discount, tax_rate)) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (due_on >= issued_on),
  check (discount <= subtotal),
  check (total > 0),
  check ((status = 'paid') = (paid_on is not null)),
  check (paid_on >= issued_on),
  unique (user_id, number),
  -- The keys include user_id so an invoice only points to its owner's rows.
  unique (user_id, id),
  -- A client with invoices cannot be deleted. Checked at the end of the
  -- statement, so deleting the account still removes both.
  foreign key (user_id, client_id) references public.clients (user_id, id),
  foreign key (user_id, project_id)
    references public.projects (user_id, id)
    on delete set null (project_id)
);

create index on public.invoices (user_id, due_on);
create index on public.invoices (user_id, client_id);
create index on public.invoices (user_id, project_id);

alter table public.invoices enable row level security;

create policy "Users manage their own invoices" on public.invoices
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.invoices from anon, authenticated;
grant select, insert, update, delete on public.invoices to authenticated;

-- What a paid invoice says must stay what was paid. Its project can still be
-- deleted, which only clears project_id.
create function public.refuse_paid_invoice_change()
returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  raise exception 'Faktur yang sudah lunas tidak bisa diubah. Batalkan lunas dulu.'
    using errcode = 'P0001';
end;
$$;

create trigger invoices_locked_when_paid
  before update of client_id, number, issued_on, due_on, items, discount, tax_rate, notes
  on public.invoices
  for each row when (old.status = 'paid' and new.status = 'paid')
  execute function public.refuse_paid_invoice_change();

alter table public.transactions
  add column invoice_id uuid,
  add foreign key (user_id, invoice_id)
    references public.invoices (user_id, id)
    on delete set null (invoice_id);

create index on public.transactions (user_id, invoice_id);

-- Records the invoice's total as income and marks it paid, in one transaction.
create function public.pay_invoice(target uuid, paid_date date)
returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  invoice public.invoices;
begin
  select * into invoice from public.invoices where id = target for update;
  if not found then
    raise exception 'Faktur tidak ditemukan.' using errcode = 'P0002';
  end if;
  if invoice.status = 'paid' then
    raise exception 'Faktur ini sudah lunas.' using errcode = 'P0001';
  end if;
  if paid_date < invoice.issued_on then
    raise exception 'Tanggal bayar tidak boleh sebelum tanggal faktur.' using errcode = 'P0001';
  end if;

  insert into public.transactions (type, amount, category, note, occurred_on, project_id, invoice_id)
  values ('income', invoice.total, 'Faktur', 'Faktur ' || invoice.number, paid_date,
    invoice.project_id, invoice.id);

  update public.invoices
    set status = 'paid', paid_on = paid_date, updated_at = now()
    where id = invoice.id;
end;
$$;

-- Undoes a payment marked by mistake: deletes its income and sends the
-- invoice back to sent.
create function public.unpay_invoice(target uuid)
returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  invoice public.invoices;
begin
  select * into invoice from public.invoices where id = target for update;
  if not found then
    raise exception 'Faktur tidak ditemukan.' using errcode = 'P0002';
  end if;
  if invoice.status <> 'paid' then
    raise exception 'Faktur ini belum lunas.' using errcode = 'P0001';
  end if;

  delete from public.transactions where invoice_id = invoice.id;
  update public.invoices
    set status = 'sent', paid_on = null, updated_at = now()
    where id = invoice.id;
end;
$$;

revoke all on function public.invoice_items_valid, public.invoice_subtotal,
  public.invoice_total, public.refuse_paid_invoice_change,
  public.pay_invoice, public.unpay_invoice from public, anon;
-- The check and the generated columns call the first three as the user.
grant execute on function public.invoice_items_valid, public.invoice_subtotal,
  public.invoice_total, public.pay_invoice, public.unpay_invoice to authenticated;
