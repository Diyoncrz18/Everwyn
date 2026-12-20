begin;
create extension if not exists pgtap with schema extensions;
select plan(43);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a6', 'faktur-a@example.test'),
  ('00000000-0000-0000-0000-0000000000b6', 'faktur-b@example.test');

-- Adds an invoice for client c1 with the given items, discount and tax.
create function pg_temp.add(items text, discount int = 0, tax smallint = 0) returns void
language sql as $$
  insert into public.invoices (client_id, number, due_on, items, discount, tax_rate)
  values ('00000000-0000-0000-0000-0000000000c1', 'X-' || gen_random_uuid(), current_date,
    items::jsonb, discount, tax)
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b6","role":"authenticated"}';
insert into public.clients (id, name) values ('00000000-0000-0000-0000-0000000000c2', 'Klien B');
insert into public.projects (id, name, client_id) values
  ('00000000-0000-0000-0000-0000000000d3', 'Proyek B', '00000000-0000-0000-0000-0000000000c2');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a6","role":"authenticated"}';
insert into public.clients (id, name) values ('00000000-0000-0000-0000-0000000000c1', 'Budi');
insert into public.projects (id, name, client_id) values
  ('00000000-0000-0000-0000-0000000000d1', 'Aplikasi kasir', '00000000-0000-0000-0000-0000000000c1');

insert into public.invoices (id, client_id, project_id, number, due_on, items, discount, tax_rate) values (
  '00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000c1',
  '00000000-0000-0000-0000-0000000000d1', 'INV-2026-001', current_date + 14,
  '[{"description": "Desain antarmuka", "quantity": 2, "unit_price": 1500000},
    {"description": "Hosting setahun", "quantity": 1, "unit_price": 750000}]',
  250000, 11
);
insert into public.invoices (id, client_id, number, due_on, items, tax_rate) values (
  '00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000c1',
  'INV-2026-002', current_date,
  '[{"description": "Jasa", "quantity": 1, "unit_price": 1234550}]', 11
);

select is((select count(*) from public.invoices), 2::bigint, 'owner sees own invoices');
select is(
  (select row(user_id, status, issued_on = current_date)::text from public.invoices where number = 'INV-2026-001'),
  '(00000000-0000-0000-0000-0000000000a6,draft,t)',
  'new invoices belong to the caller, start as drafts and are issued today'
);
select is(
  (select row(subtotal, total)::text from public.invoices where number = 'INV-2026-001'),
  '(3750000.00,3885000.00)', 'the total takes off the discount, then adds the tax'
);
select is(
  (select total from public.invoices where number = 'INV-2026-002'),
  1370351::numeric, 'tax is rounded to whole rupiah, halves going up'
);

select throws_ok($$select pg_temp.add('[]')$$, '23514', null, 'an invoice needs at least one item');
select throws_ok(
  $$select pg_temp.add((select jsonb_agg(jsonb_build_object('description', 'x', 'quantity', 1, 'unit_price', 1))
    from generate_series(1, 51))::text)$$,
  '23514', null, 'an invoice has at most 50 items'
);
select throws_ok($$select pg_temp.add('{"description": "x", "quantity": 1, "unit_price": 1}')$$, '23514', null, 'items are a list');
select throws_ok($$select pg_temp.add('[{"description": "  ", "quantity": 1, "unit_price": 1}]')$$, '23514', null, 'items need a description');
select throws_ok(
  format($$select pg_temp.add('[{"description": "%s", "quantity": 1, "unit_price": 1}]')$$, repeat('a', 201)),
  '23514', null, 'descriptions are at most 200 characters'
);
select throws_ok($$select pg_temp.add('[{"description": "x", "quantity": 0, "unit_price": 1}]')$$, '23514', null, 'quantities are at least 1');
select throws_ok($$select pg_temp.add('[{"description": "x", "quantity": 1.5, "unit_price": 1}]')$$, '23514', null, 'quantities are whole numbers');
select throws_ok($$select pg_temp.add('[{"description": "x", "quantity": 1, "unit_price": -1}]')$$, '23514', null, 'prices cannot be negative');
select throws_ok($$select pg_temp.add('[{"description": "x", "quantity": 1, "unit_price": 0.5}]')$$, '23514', null, 'prices are whole rupiah');
select throws_ok($$select pg_temp.add('[{"description": "x", "quantity": 1, "unit_price": "100"}]')$$, '23514', null, 'prices are numbers');
select throws_ok($$select pg_temp.add('[{"description": "x", "quantity": 1}]')$$, '23514', null, 'items need a price');
select throws_ok($$select pg_temp.add('[{"description": "x", "quantity": 1, "unit_price": 100}]', 101)$$, '23514', null, 'the discount cannot be more than the subtotal');
select throws_ok($$select pg_temp.add('[{"description": "x", "quantity": 1, "unit_price": 100}]', 0, 101::smallint)$$, '23514', null, 'tax is at most 100 percent');
select throws_ok($$select pg_temp.add('[{"description": "x", "quantity": 1, "unit_price": 0}]')$$, '23514', null, 'the total must be more than 0');
select throws_ok(
  $$insert into public.invoices (client_id, number, issued_on, due_on, items) values
    ('00000000-0000-0000-0000-0000000000c1', 'X', '2027-01-10', '2027-01-09', '[{"description": "x", "quantity": 1, "unit_price": 1}]')$$,
  '23514', null, 'the due date cannot come before the invoice date'
);
select throws_ok(
  $$insert into public.invoices (client_id, number, due_on, items) values
    ('00000000-0000-0000-0000-0000000000c1', '  ', current_date, '[{"description": "x", "quantity": 1, "unit_price": 1}]')$$,
  '23514', null, 'invoices need a number'
);
select throws_ok(
  $$insert into public.invoices (client_id, number, due_on, items) values
    ('00000000-0000-0000-0000-0000000000c1', 'INV-2026-001', current_date, '[{"description": "x", "quantity": 1, "unit_price": 1}]')$$,
  '23505', null, 'numbers are not used twice'
);
select throws_ok(
  $$insert into public.invoices (client_id, number, due_on, items) values
    ('00000000-0000-0000-0000-0000000000c2', 'X', current_date, '[{"description": "x", "quantity": 1, "unit_price": 1}]')$$,
  '23503', null, 'invoices cannot be for someone else''s client'
);
select throws_ok(
  $$insert into public.invoices (client_id, project_id, number, due_on, items) values
    ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000d3', 'X', current_date, '[{"description": "x", "quantity": 1, "unit_price": 1}]')$$,
  '23503', null, 'invoices cannot point to someone else''s project'
);
select throws_ok(
  $$insert into public.invoices (user_id, client_id, number, due_on, items) values
    ('00000000-0000-0000-0000-0000000000b6', '00000000-0000-0000-0000-0000000000c2', 'X', current_date, '[{"description": "x", "quantity": 1, "unit_price": 1}]')$$,
  '42501', null, 'invoices cannot be added for someone else'
);

select lives_ok($$select public.pay_invoice('00000000-0000-0000-0000-0000000000f1', current_date)$$, 'an invoice can be paid');
select is(
  (select row(type, amount, category, note, occurred_on = current_date, project_id)::text
    from public.transactions where invoice_id = '00000000-0000-0000-0000-0000000000f1'),
  '(income,3885000.00,Faktur,"Faktur INV-2026-001",t,00000000-0000-0000-0000-0000000000d1)',
  'paying records the total as income for the invoice''s project'
);
select is(
  (select row(status, paid_on = current_date)::text from public.invoices where number = 'INV-2026-001'),
  '(paid,t)', 'paying marks the invoice paid'
);
select throws_ok(
  $$select public.pay_invoice('00000000-0000-0000-0000-0000000000f1', current_date)$$,
  'P0001', 'Faktur ini sudah lunas.', 'an invoice is paid only once'
);
select throws_ok(
  $$select public.pay_invoice('00000000-0000-0000-0000-0000000000f2', current_date - 1)$$,
  'P0001', 'Tanggal bayar tidak boleh sebelum tanggal faktur.', 'payments cannot come before the invoice'
);
select throws_ok(
  $$update public.invoices set discount = 0 where number = 'INV-2026-001'$$,
  'P0001', 'Faktur yang sudah lunas tidak bisa diubah. Batalkan lunas dulu.', 'a paid invoice cannot be changed'
);

select lives_ok($$select public.unpay_invoice('00000000-0000-0000-0000-0000000000f1')$$, 'a payment can be undone');
select is(
  (select row(
    (select count(*) from public.transactions where invoice_id = '00000000-0000-0000-0000-0000000000f1'),
    status, paid_on is null)::text
  from public.invoices where number = 'INV-2026-001'),
  '(0,sent,t)', 'undoing deletes the income and sends the invoice back to sent'
);
select throws_ok(
  $$select public.unpay_invoice('00000000-0000-0000-0000-0000000000f1')$$,
  'P0001', 'Faktur ini belum lunas.', 'only a paid invoice can be undone'
);

do $$ begin perform public.pay_invoice('00000000-0000-0000-0000-0000000000f1', current_date); end $$;
select lives_ok(
  $$delete from public.projects where id = '00000000-0000-0000-0000-0000000000d1'$$,
  'a project with a paid invoice can still be deleted'
);
delete from public.invoices where number = 'INV-2026-001';
select is(
  (select count(*) from public.transactions where note = 'Faktur INV-2026-001' and invoice_id is null),
  1::bigint, 'deleting a paid invoice keeps its income in Keuangan'
);
select throws_ok(
  $$delete from public.clients where id = '00000000-0000-0000-0000-0000000000c1'$$,
  '23503', null, 'a client with invoices cannot be deleted'
);

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b6","role":"authenticated"}';
select is((select count(*) from public.invoices), 0::bigint, 'others cannot see the invoices');
select throws_ok(
  $$select public.pay_invoice('00000000-0000-0000-0000-0000000000f2', current_date)$$,
  'P0002', 'Faktur tidak ditemukan.', 'others cannot pay the invoice'
);
update public.invoices set notes = 'Diubah' where number = 'INV-2026-002';
delete from public.invoices where number = 'INV-2026-002';

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a6","role":"authenticated"}';
select is(
  (select count(*) from public.invoices where number = 'INV-2026-002' and notes is null),
  1::bigint, 'others cannot change or delete the invoice'
);

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select * from public.invoices', '42501', null, 'visitors who are not signed in cannot read invoices');
select throws_ok(
  $$select public.pay_invoice('00000000-0000-0000-0000-0000000000f2', current_date)$$,
  '42501', null, 'visitors who are not signed in cannot pay invoices'
);

reset role;
select lives_ok(
  $$delete from auth.users where id = '00000000-0000-0000-0000-0000000000a6'$$,
  'an account with clients and invoices can be deleted'
);
select is(
  (select count(*) from public.invoices where user_id = '00000000-0000-0000-0000-0000000000a6'),
  0::bigint, 'invoices go with their account'
);

select * from finish();
rollback;
