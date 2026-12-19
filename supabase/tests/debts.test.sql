begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a4', 'utang-a@example.test'),
  ('00000000-0000-0000-0000-0000000000b4', 'utang-b@example.test');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}';

insert into public.debts (id, kind, person, amount, started_on, due_on) values
  ('00000000-0000-0000-0000-0000000000f5', 'payable', 'Koperasi', 1000000, '2027-01-01', '2027-02-01');
insert into public.debts (id, kind, person, amount) values
  ('00000000-0000-0000-0000-0000000000f6', 'receivable', 'Rina', 500000);
select is((select count(*) from public.debts), 2::bigint, 'owner sees own debts');
select is((select user_id from public.debts where person = 'Rina'), '00000000-0000-0000-0000-0000000000a4'::uuid, 'new debts belong to the caller');
select is(
  (select row(started_on = current_date, due_on is null)::text from public.debts where person = 'Rina'),
  '(t,t)', 'debts start today and need no due date'
);

select throws_ok($$insert into public.debts (kind, person, amount) values ('payable', '  ', 1)$$, '23514', null, 'names cannot be empty');
select throws_ok($$insert into public.debts (kind, person, amount) values ('payable', repeat('a', 81), 1)$$, '23514', null, 'names are at most 80 characters');
select throws_ok($$insert into public.debts (kind, person, amount) values ('payable', 'x', 0)$$, '23514', null, 'amounts must be more than 0');
select throws_ok($$insert into public.debts (kind, person, amount) values ('loan', 'x', 1)$$, '23514', null, 'debts are payable or receivable');
select throws_ok(
  $$insert into public.debts (kind, person, amount, started_on, due_on) values ('payable', 'x', 1, '2027-01-10', '2027-01-09')$$,
  '23514', null, 'due dates cannot come before the start'
);
select throws_ok(
  $$insert into public.debts (kind, person, amount, user_id) values ('payable', 'x', 1, '00000000-0000-0000-0000-0000000000b4')$$,
  '42501', null, 'debts cannot be added for someone else'
);

select lives_ok(
  $$insert into public.debt_payments (id, debt_id, amount, paid_on) values ('00000000-0000-0000-0000-0000000000e5', '00000000-0000-0000-0000-0000000000f5', 400000, '2027-01-15')$$,
  'a payment can be recorded'
);
select lives_ok(
  $$insert into public.debt_payments (debt_id, amount, paid_on) values ('00000000-0000-0000-0000-0000000000f5', 600000, '2027-01-20')$$,
  'the last payment can bring the debt to exactly 0'
);
select throws_ok(
  $$insert into public.debt_payments (debt_id, amount, paid_on) values ('00000000-0000-0000-0000-0000000000f5', 1, '2027-01-21')$$,
  'P0001', 'Jumlahnya lebih dari sisa.', 'payments cannot add up to more than the debt'
);
select throws_ok(
  $$insert into public.debt_payments (debt_id, amount, paid_on) values ('00000000-0000-0000-0000-0000000000f6', 1, current_date - 1)$$,
  'P0001', 'Tanggal bayar tidak boleh sebelum tanggal pinjam.', 'payments cannot come before the debt'
);
select throws_ok(
  $$insert into public.debt_payments (debt_id, amount, paid_on) values ('00000000-0000-0000-0000-0000000000f6', 0, current_date)$$,
  '23514', null, 'payments must be more than 0'
);
select throws_ok(
  $$update public.debts set amount = 900000 where id = '00000000-0000-0000-0000-0000000000f5'$$,
  'P0001', 'Jumlahnya kurang dari yang sudah dibayar.', 'a debt cannot become smaller than what is paid'
);
select lives_ok(
  $$update public.debts set amount = 1200000, notes = 'Ditambah' where id = '00000000-0000-0000-0000-0000000000f5'$$,
  'a debt can grow'
);
select throws_ok(
  $$update public.debts set started_on = '2027-01-16' where id = '00000000-0000-0000-0000-0000000000f5'$$,
  'P0001', 'Tanggal pinjam tidak boleh setelah tanggal cicilan pertama.', 'a debt cannot start after its first payment'
);
select throws_ok(
  $$update public.debt_payments set amount = 1 where id = '00000000-0000-0000-0000-0000000000e5'$$,
  '42501', null, 'payments cannot be edited'
);

-- add_debt_payment records a payment only while the debt still has what the form showed left.
insert into public.debts (id, kind, person, amount, started_on) values
  ('00000000-0000-0000-0000-0000000000f7', 'receivable', 'Sari', 300000, '2027-01-01');
do $$ begin
  perform set_config('test.first', public.add_debt_payment('00000000-0000-0000-0000-0000000000f7', 100000, '2027-01-05', 'Transfer', 300000)::text, true);
  perform public.add_debt_payment('00000000-0000-0000-0000-0000000000f7', 50000, '2027-01-06', '', 200000);
end $$;
select is(
  (select string_agg(row(id = current_setting('test.first')::uuid, amount, paid_on, note)::text, ' ' order by paid_on)
    from public.debt_payments where debt_id = '00000000-0000-0000-0000-0000000000f7'),
  '(t,100000.00,2027-01-05,Transfer) (f,50000.00,2027-01-06,)',
  'add_debt_payment records payments while the left amount matches, and returns the new id'
);
select throws_ok(
  $$select public.add_debt_payment('00000000-0000-0000-0000-0000000000f7', 50000, '2027-01-07', '', 300000)$$,
  'P0001', 'Sisa sudah berubah. Muat ulang halaman.', 'a payment is refused when the left amount has changed'
);
select throws_ok(
  $$select public.add_debt_payment('00000000-0000-0000-0000-0000000000f7', 50000, '2027-01-07', '', null)$$,
  'P0001', 'Sisa sudah berubah. Muat ulang halaman.', 'a payment is refused without the left amount'
);
select throws_ok(
  $$select public.add_debt_payment('00000000-0000-0000-0000-0000000000f7', 150001, '2027-01-07', '', 150000)$$,
  'P0001', 'Jumlahnya lebih dari sisa.', 'add_debt_payment cannot pay more than what is left'
);

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b4","role":"authenticated"}';
select is(
  (select count(*) from public.debts) + (select count(*) from public.debt_payments),
  0::bigint, 'others cannot see the debts or their payments'
);
select throws_ok(
  $$insert into public.debt_payments (debt_id, amount, paid_on) values ('00000000-0000-0000-0000-0000000000f6', 1, current_date)$$,
  '23503', null, 'payments cannot point to someone else''s debt'
);
select throws_ok(
  $$select public.add_debt_payment('00000000-0000-0000-0000-0000000000f7', 1, current_date, '', 150000)$$,
  'P0001', 'Catatan ini sudah dihapus. Muat ulang halaman.', 'others cannot pay into the debt'
);
update public.debts set amount = 1 where id = '00000000-0000-0000-0000-0000000000f6';
delete from public.debts where id = '00000000-0000-0000-0000-0000000000f6';

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}';
select is((select amount from public.debts where id = '00000000-0000-0000-0000-0000000000f6'), 500000::numeric, 'others cannot change or delete the debt');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select * from public.debts', '42501', null, 'visitors who are not signed in cannot read debts');
select throws_ok('select * from public.debt_payments', '42501', null, 'visitors who are not signed in cannot read payments');
select throws_ok(
  $$select public.add_debt_payment('00000000-0000-0000-0000-0000000000f7', 1, current_date, '', 150000)$$,
  '42501', null, 'visitors who are not signed in cannot record payments'
);

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}';
delete from public.debt_payments where id = '00000000-0000-0000-0000-0000000000e5';
select is(
  (select sum(amount) from public.debt_payments where debt_id = '00000000-0000-0000-0000-0000000000f5'),
  600000::numeric, 'a wrong payment can be deleted'
);
delete from public.debts where id = '00000000-0000-0000-0000-0000000000f5';
select is(
  (select count(*) from public.debt_payments where debt_id = '00000000-0000-0000-0000-0000000000f5'),
  0::bigint, 'deleting a debt deletes its payments'
);
select throws_ok(
  $$select public.add_debt_payment('00000000-0000-0000-0000-0000000000f5', 1, '2027-01-21', '', 600000)$$,
  'P0001', 'Catatan ini sudah dihapus. Muat ulang halaman.', 'a deleted debt cannot be paid'
);

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000a4';
select is((select count(*) from public.debts where user_id = '00000000-0000-0000-0000-0000000000a4'), 0::bigint, 'debts go with their account');

select * from finish();
rollback;
