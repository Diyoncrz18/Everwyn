begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a3', 'tagihan-a@example.test'),
  ('00000000-0000-0000-0000-0000000000b3', 'tagihan-b@example.test');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}';

insert into public.bills (id, name, amount, due_day, next_due_on) values
  ('00000000-0000-0000-0000-0000000000f3', 'Listrik', 350000, 31, '2027-01-31');
insert into public.bills (id, name, amount, category, repeat, due_day, next_due_on) values
  ('00000000-0000-0000-0000-0000000000f4', 'Domain', 200000, 'Langganan', 'yearly', 12, '2027-03-12');
select is((select count(*) from public.bills), 2::bigint, 'owner sees own bills');
select is((select user_id from public.bills where name = 'Listrik'), '00000000-0000-0000-0000-0000000000a3'::uuid, 'new bills belong to the caller');
select is(
  (select row(repeat, category, active)::text from public.bills where name = 'Listrik'),
  '(monthly,Tagihan,t)', 'new bills repeat monthly, count as Tagihan and are active'
);

select throws_ok($$insert into public.bills (name, amount, due_day, next_due_on) values ('  ', 1, 1, '2027-01-01')$$, '23514', null, 'names cannot be empty');
select throws_ok($$insert into public.bills (name, amount, due_day, next_due_on) values (repeat('a', 81), 1, 1, '2027-01-01')$$, '23514', null, 'names are at most 80 characters');
select throws_ok($$insert into public.bills (name, amount, due_day, next_due_on) values ('x', 0, 1, '2027-01-01')$$, '23514', null, 'amounts must be more than 0');
select throws_ok($$insert into public.bills (name, amount, repeat, due_day, next_due_on) values ('x', 1, 'weekly', 1, '2027-01-01')$$, '23514', null, 'bills repeat monthly or yearly');
select throws_ok($$insert into public.bills (name, amount, due_day, next_due_on) values ('x', 1, 32, '2027-01-01')$$, '23514', null, 'due days are 1 to 31');
select throws_ok(
  $$insert into public.bills (name, amount, due_day, next_due_on, user_id) values ('x', 1, 1, '2027-01-01', '00000000-0000-0000-0000-0000000000b3')$$,
  '42501', null, 'bills cannot be added for someone else'
);

select is(public.pay_bill('00000000-0000-0000-0000-0000000000f3', 362500, '2027-01-30'), '2027-02-28'::date, 'paying a bill on the 31st moves it to the end of February');
select is(
  (select row(type, amount, category, note, occurred_on, bill_id)::text from public.transactions where bill_id = '00000000-0000-0000-0000-0000000000f3'),
  '(expense,362500.00,Tagihan,Listrik,2027-01-30,00000000-0000-0000-0000-0000000000f3)',
  'paying records an expense with the amount paid, the category and the bill'
);
select is(public.pay_bill('00000000-0000-0000-0000-0000000000f3', 350000, '2027-02-27'), '2027-03-31'::date, 'after February it returns to the 31st');
select is(public.pay_bill('00000000-0000-0000-0000-0000000000f4', 200000, '2027-03-10'), '2028-03-12'::date, 'yearly bills move on by a year');

update public.bills set active = false where id = '00000000-0000-0000-0000-0000000000f4';
select throws_ok($$select public.pay_bill('00000000-0000-0000-0000-0000000000f4', 1, '2027-03-10')$$, 'P0001', null, 'stopped bills cannot be paid');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b3","role":"authenticated"}';
select is((select count(*) from public.bills), 0::bigint, 'others cannot see the bills');
select throws_ok($$select public.pay_bill('00000000-0000-0000-0000-0000000000f3', 1, '2027-01-30')$$, 'P0002', null, 'others cannot pay the bill');
select throws_ok(
  $$insert into public.transactions (type, amount, occurred_on, bill_id) values ('expense', 1, '2027-01-30', '00000000-0000-0000-0000-0000000000f3')$$,
  '23503', null, 'transactions cannot point to someone else''s bill'
);
update public.bills set amount = 1 where id = '00000000-0000-0000-0000-0000000000f3';
delete from public.bills where id = '00000000-0000-0000-0000-0000000000f3';

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}';
select is((select amount from public.bills where id = '00000000-0000-0000-0000-0000000000f3'), 350000::numeric, 'others cannot change or delete the bill');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select * from public.bills', '42501', null, 'visitors who are not signed in cannot read bills');
select throws_ok($$select public.pay_bill('00000000-0000-0000-0000-0000000000f3', 1, '2027-01-30')$$, '42501', null, 'visitors who are not signed in cannot pay bills');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}';
delete from public.bills where id = '00000000-0000-0000-0000-0000000000f3';
select is(
  (select count(*) from public.transactions where note = 'Listrik' and bill_id is null),
  2::bigint, 'deleting a bill keeps its payments in Keuangan'
);

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000a3';
select is((select count(*) from public.bills where user_id = '00000000-0000-0000-0000-0000000000a3'), 0::bigint, 'bills go with their account');

select * from finish();
rollback;
