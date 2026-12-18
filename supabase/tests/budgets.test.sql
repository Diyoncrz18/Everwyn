begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a2', 'anggaran-a@example.test'),
  ('00000000-0000-0000-0000-0000000000b2', 'anggaran-b@example.test');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';

insert into public.budgets (id, category, amount) values
  ('00000000-0000-0000-0000-0000000000f2', 'Makan', 2000000);
select is((select count(*) from public.budgets), 1::bigint, 'owner sees own budget');
select is((select user_id from public.budgets), '00000000-0000-0000-0000-0000000000a2'::uuid, 'new budgets belong to the caller');

select throws_ok($$insert into public.budgets (category, amount) values ('', 1)$$, '23514', null, 'categories cannot be empty');
select throws_ok($$insert into public.budgets (category, amount) values ('   ', 1)$$, '23514', null, 'categories cannot be only spaces');
select throws_ok($$insert into public.budgets (category, amount) values (repeat('a', 61), 1)$$, '23514', null, 'categories are at most 60 characters');
select throws_ok($$insert into public.budgets (category, amount) values (' tanpa KATEGORI ', 1)$$, '23514', null, 'uncategorized spending cannot get a budget');
select throws_ok($$insert into public.budgets (category, amount) values ('Hiburan', 0)$$, '23514', null, 'amounts must be more than 0');
select throws_ok($$insert into public.budgets (category, amount) values (' makan ', 500000)$$, '23505', null, 'one budget per category, ignoring case and spaces');
select throws_ok(
  $$insert into public.budgets (category, amount, user_id) values ('Hiburan', 1, '00000000-0000-0000-0000-0000000000b2')$$,
  '42501', null, 'budgets cannot be added for someone else'
);

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}';
select lives_ok($$insert into public.budgets (category, amount) values ('Makan', 1000000)$$, 'others can budget the same category');
select is((select count(*) from public.budgets), 1::bigint, 'others see only their own budgets');
update public.budgets set amount = 1 where id = '00000000-0000-0000-0000-0000000000f2';
delete from public.budgets where id = '00000000-0000-0000-0000-0000000000f2';

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select is((select amount from public.budgets where id = '00000000-0000-0000-0000-0000000000f2'), 2000000::numeric, 'others cannot change or delete the budget');
select throws_ok(
  $$update public.budgets set user_id = '00000000-0000-0000-0000-0000000000b2'$$,
  '42501', null, 'budgets cannot be given to someone else'
);

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select * from public.budgets', '42501', null, 'visitors who are not signed in cannot read budgets');

reset role;
select is((select count(*) from public.budgets where user_id = '00000000-0000-0000-0000-0000000000a2'), 1::bigint, 'the budget is still there');
delete from auth.users where id = '00000000-0000-0000-0000-0000000000a2';
select is((select count(*) from public.budgets where user_id = '00000000-0000-0000-0000-0000000000a2'), 0::bigint, 'budgets go with their account');

select * from finish();
rollback;
