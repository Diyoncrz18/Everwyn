begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

insert into public.transactions (type, amount, occurred_on) values ('income', 100, '2026-01-01');
insert into public.meetings (title, starts_at, ends_at) values ('Sync', now(), now() + interval '1 hour');
insert into public.projects (name) values ('Everwyn');

select is((select count(*) from public.transactions), 1::bigint, 'owner sees own transaction');
select is((select income from public.daily_cashflow), 100::numeric, 'owner sees own cashflow');
select is((select count(*) from public.meetings), 1::bigint, 'owner sees own meeting');
select is((select count(*) from public.projects), 1::bigint, 'owner sees own project');

insert into public.transactions (type, amount, occurred_on) values ('expense', 30, '2026-01-31'), ('expense', 99, '2026-02-01');
select results_eq(
  $$select * from public.expense_by_category('2026-01-01', '2026-01-31')$$,
  $$values ('Tanpa kategori', 30::numeric)$$,
  'owner sees own expenses inside the range'
);

insert into public.meeting_categories (id, name, color) values
  ('00000000-0000-0000-0000-0000000000c1', 'Klien', '#0d9488'), ('00000000-0000-0000-0000-0000000000c2', 'Tim', '#2563eb');
update public.meetings set category_id = '00000000-0000-0000-0000-0000000000c2';
delete from public.meeting_categories where name = 'Tim';
select results_eq(
  'select title, category_id from public.meetings',
  $$values ('Sync', null::uuid)$$,
  'deleting a category keeps its meetings'
);
select throws_ok($$insert into public.meeting_categories (name, color) values ('x', 'red')$$, '23514', null, 'colors must be hex');
select throws_ok($$insert into public.projects (name, github_repo) values ('x', 'https://evil.test')$$, '23514', null, 'repositories must be owner/name');
select throws_ok($$insert into public.projects (name, start_date, due_date) values ('x', '2026-01-02', '2026-01-01')$$, '23514', null, 'projects cannot end before they start');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';

select is_empty('select 1 from public.transactions', 'other user sees no transactions');
select is_empty('select 1 from public.daily_cashflow', 'other user sees no cashflow');
select is_empty($$update public.transactions set amount = 1 returning 1$$, 'other user cannot change transactions');
select is_empty($$delete from public.transactions returning 1$$, 'other user cannot delete transactions');
select is_empty($$select 1 from public.expense_by_category('2026-01-01', '2026-01-31')$$, 'other user sees no expenses');
select is_empty('select 1 from public.meetings', 'other user sees no meetings');
select is_empty('select 1 from public.meeting_categories', 'other user sees no categories');
select throws_ok(
  $$insert into public.meetings (title, starts_at, ends_at, category_id) values ('x', now(), now() + interval '1 hour', '00000000-0000-0000-0000-0000000000c1')$$,
  '23503', null, 'cannot use a category of another user'
);
select is_empty('select 1 from public.projects', 'other user sees no projects');
select throws_ok(
  $$insert into public.projects (user_id, name) values ('00000000-0000-0000-0000-00000000000a', 'x')$$,
  '42501', null, 'cannot insert rows for another user'
);

set local role anon;
select throws_ok('select 1 from public.transactions', '42501', null, 'anonymous has no access');
select throws_ok($$select 1 from public.expense_by_category('2026-01-01', '2026-01-31')$$, '42501', null, 'anonymous cannot call the function');

select throws_ok('select 1 from public.meeting_categories', '42501', null, 'anonymous cannot see categories');

select * from finish();
rollback;
