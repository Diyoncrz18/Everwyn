begin;
create extension if not exists pgtap with schema extensions;
select plan(42);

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

insert into public.projects (id, name) values
  ('00000000-0000-0000-0000-0000000000d1', 'Kasir'), ('00000000-0000-0000-0000-0000000000d2', 'Batal');
insert into public.transactions (type, amount, occurred_on, project_id) values
  ('income', 500, '2025-01-01', '00000000-0000-0000-0000-0000000000d1'),
  ('expense', 200, '2025-01-02', '00000000-0000-0000-0000-0000000000d1'),
  ('expense', 7, '2025-01-03', '00000000-0000-0000-0000-0000000000d2');
select results_eq(
  $$select income, expense from public.project_totals where project_id = '00000000-0000-0000-0000-0000000000d1'$$,
  $$values (500::numeric, 200::numeric)$$,
  'project totals only count their own transactions'
);
delete from public.projects where name = 'Batal';
select results_eq(
  'select project_id from public.transactions where amount = 7',
  'values (null::uuid)',
  'deleting a project keeps its transactions'
);

insert into public.notes (id, title) values ('00000000-0000-0000-0000-0000000000e1', 'Ide');
select results_eq('select title, color from public.notes', $$values ('Ide', 'gray')$$, 'owner sees own note');
select throws_ok($$insert into public.notes (color) values ('red')$$, '23514', null, 'notes only use known colors');

insert into public.note_boxes (id, name) values
  ('00000000-0000-0000-0000-0000000000f1', 'Bisnis'), ('00000000-0000-0000-0000-0000000000f2', 'Batal');
update public.notes set box_id = '00000000-0000-0000-0000-0000000000f2';
delete from public.note_boxes where name = 'Batal';
select results_eq('select title, box_id from public.notes', $$values ('Ide', null::uuid)$$, 'deleting a box keeps its notes');
select throws_ok($$insert into public.note_boxes (name) values ('')$$, '23514', null, 'boxes need a name');

insert into public.ai_settings (base_url, model) values ('http://localhost:20128/v1', 'ok');
select is((select model from public.ai_settings), 'ok', 'owner sees own AI settings');
select throws_ok(
  $$update public.ai_settings set base_url = 'javascript:alert(1)'$$, '23514', null, 'AI address must be a web address'
);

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
select is_empty('select 1 from public.project_totals', 'other user sees no project totals');
select throws_ok(
  $$insert into public.transactions (type, amount, occurred_on, project_id) values ('income', 1, '2026-01-01', '00000000-0000-0000-0000-0000000000d1')$$,
  '23503', null, 'cannot use a project of another user'
);
select is_empty('select 1 from public.projects', 'other user sees no projects');
select throws_ok(
  $$insert into public.projects (user_id, name) values ('00000000-0000-0000-0000-00000000000a', 'x')$$,
  '42501', null, 'cannot insert rows for another user'
);
select is_empty('select 1 from public.notes', 'other user sees no notes');
select throws_ok(
  $$insert into public.notes (id, title) values ('00000000-0000-0000-0000-0000000000e1', 'x') on conflict (id) do update set title = 'x'$$,
  '42501', null, 'other user cannot overwrite a note'
);
select is_empty('select 1 from public.note_boxes', 'other user sees no note boxes');
select throws_ok(
  $$insert into public.notes (title, box_id) values ('x', '00000000-0000-0000-0000-0000000000f1')$$,
  '23503', null, 'cannot use a box of another user'
);
select is_empty('select 1 from public.ai_settings', 'other user sees no AI settings');
select throws_ok(
  $$insert into public.ai_settings (user_id, base_url, model) values ('00000000-0000-0000-0000-00000000000a', 'https://x/v1', 'x') on conflict (user_id) do update set base_url = excluded.base_url$$,
  '42501', null, 'other user cannot write AI settings'
);

set local role anon;
select throws_ok('select 1 from public.transactions', '42501', null, 'anonymous has no access');
select throws_ok($$select 1 from public.expense_by_category('2026-01-01', '2026-01-31')$$, '42501', null, 'anonymous cannot call the function');

select throws_ok('select 1 from public.meeting_categories', '42501', null, 'anonymous cannot see categories');

select throws_ok('select 1 from public.project_totals', '42501', null, 'anonymous cannot see project totals');

select throws_ok('select 1 from public.notes', '42501', null, 'anonymous cannot see notes');

select throws_ok('select 1 from public.note_boxes', '42501', null, 'anonymous cannot see note boxes');
select throws_ok('select 1 from public.ai_settings', '42501', null, 'anonymous cannot see AI settings');

select * from finish();
rollback;
