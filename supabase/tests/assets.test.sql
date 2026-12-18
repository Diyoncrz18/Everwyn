begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'aset-a@example.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'aset-b@example.test');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';

insert into public.assets (id, name, category, purchase_price, current_value) values
  ('00000000-0000-0000-0000-0000000000f1', 'Laptop', 'electronics', 18000000, 13000000);
select is((select count(*) from public.assets), 1::bigint, 'owner sees own asset');
select is((select user_id from public.assets), '00000000-0000-0000-0000-0000000000a1'::uuid, 'new assets belong to the caller');
select is((select status from public.assets), 'owned', 'new assets start as owned');
select is((select category from public.assets where name = 'Laptop'), 'electronics', 'the category is kept');

select throws_ok($$insert into public.assets (name) values ('')$$, '23514', null, 'names cannot be empty');
select throws_ok($$insert into public.assets (name) values (repeat('a', 121))$$, '23514', null, 'names are at most 120 characters');
select throws_ok($$insert into public.assets (name, category) values ('x', 'boat')$$, '23514', null, 'categories come from the list');
select throws_ok($$insert into public.assets (name, status) values ('x', 'stolen')$$, '23514', null, 'statuses come from the list');
select throws_ok($$insert into public.assets (name, purchase_price) values ('x', -1)$$, '23514', null, 'prices cannot be negative');
select throws_ok($$insert into public.assets (name, current_value) values ('x', -1)$$, '23514', null, 'values cannot be negative');
select throws_ok($$insert into public.assets (name, location) values ('x', repeat('a', 201))$$, '23514', null, 'locations are at most 200 characters');
select throws_ok(
  $$insert into public.assets (name, user_id) values ('x', '00000000-0000-0000-0000-0000000000b1')$$,
  '42501', null, 'assets cannot be added for someone else'
);

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
select is((select count(*) from public.assets), 0::bigint, 'others cannot see the asset');
update public.assets set name = 'Diambil' where id = '00000000-0000-0000-0000-0000000000f1';
delete from public.assets where id = '00000000-0000-0000-0000-0000000000f1';

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select name from public.assets where id = '00000000-0000-0000-0000-0000000000f1'), 'Laptop', 'others cannot change or delete the asset');
select throws_ok(
  $$update public.assets set user_id = '00000000-0000-0000-0000-0000000000b1'$$,
  '42501', null, 'assets cannot be given to someone else'
);

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select * from public.assets', '42501', null, 'visitors who are not signed in cannot read assets');

reset role;
select is((select count(*) from public.assets where user_id = '00000000-0000-0000-0000-0000000000a1'), 1::bigint, 'the asset is still there');
delete from auth.users where id = '00000000-0000-0000-0000-0000000000a1';
select is((select count(*) from public.assets where user_id = '00000000-0000-0000-0000-0000000000a1'), 0::bigint, 'assets go with their account');

select * from finish();
rollback;
