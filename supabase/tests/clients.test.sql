begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a5', 'klien-a@example.test'),
  ('00000000-0000-0000-0000-0000000000b5', 'klien-b@example.test');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a5","role":"authenticated"}';

insert into public.clients (id, name, company, email, phone) values
  ('00000000-0000-0000-0000-0000000000c5', 'Budi Santoso', 'PT Sinar Jaya', 'budi@sinarjaya.test', '+62 812-3456-7890');
insert into public.clients (id, name) values
  ('00000000-0000-0000-0000-0000000000c6', 'Toko Maju');
select is((select count(*) from public.clients), 2::bigint, 'owner sees own clients');
select is((select user_id from public.clients where name = 'Toko Maju'), '00000000-0000-0000-0000-0000000000a5'::uuid, 'new clients belong to the caller');
select is(
  (select row(company is null, email is null, phone is null, notes is null)::text from public.clients where name = 'Toko Maju'),
  '(t,t,t,t)', 'only the name is required'
);

select throws_ok($$insert into public.clients (name) values ('  ')$$, '23514', null, 'names cannot be empty');
select throws_ok($$insert into public.clients (name) values (repeat('a', 81))$$, '23514', null, 'names are at most 80 characters');
select throws_ok($$insert into public.clients (name, company) values ('x', '')$$, '23514', null, 'an empty company is stored as null, not as text');
select throws_ok($$insert into public.clients (name, email) values ('x', 'budi@')$$, '23514', null, 'emails need a domain');
select throws_ok($$insert into public.clients (name, email) values ('x', repeat('a', 250) || '@b.co')$$, '23514', null, 'emails are at most 254 characters');
select throws_ok($$insert into public.clients (name, phone) values ('x', 'abc')$$, '23514', null, 'phones are digits');
select throws_ok($$insert into public.clients (name, phone) values ('x', '12345')$$, '23514', null, 'phones have at least 6 digits');
select lives_ok(
  $$insert into public.clients (name, phone) values ('Kantor', '(021) 555 1234'), ('Rumah', '0812-3456-7890')$$,
  'phones can have spaces, dashes and brackets'
);
select throws_ok($$insert into public.clients (name, notes) values ('x', repeat('a', 501))$$, '23514', null, 'notes are at most 500 characters');
select throws_ok(
  $$insert into public.clients (name, user_id) values ('x', '00000000-0000-0000-0000-0000000000b5')$$,
  '42501', null, 'clients cannot be added for someone else'
);

insert into public.projects (id, name, client_id) values
  ('00000000-0000-0000-0000-0000000000d5', 'Aplikasi kasir', '00000000-0000-0000-0000-0000000000c5'),
  ('00000000-0000-0000-0000-0000000000d6', 'Toko online', '00000000-0000-0000-0000-0000000000c6');
select is(
  (select client_id from public.projects where id = '00000000-0000-0000-0000-0000000000d5'),
  '00000000-0000-0000-0000-0000000000c5'::uuid, 'a project can belong to a client'
);
select lives_ok(
  $$update public.projects set client_id = '00000000-0000-0000-0000-0000000000c6' where id = '00000000-0000-0000-0000-0000000000d5'$$,
  'a project can move to another client'
);
select lives_ok(
  $$update public.clients set name = 'Budi S.', updated_at = now() where id = '00000000-0000-0000-0000-0000000000c5'$$,
  'a client can be changed'
);

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b5","role":"authenticated"}';
select is((select count(*) from public.clients), 0::bigint, 'others cannot see the clients');
select throws_ok(
  $$insert into public.projects (name, client_id) values ('Curian', '00000000-0000-0000-0000-0000000000c5')$$,
  '23503', null, 'projects cannot point to someone else''s client'
);
update public.clients set name = 'Diubah' where id = '00000000-0000-0000-0000-0000000000c5';
delete from public.clients where id = '00000000-0000-0000-0000-0000000000c5';

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a5","role":"authenticated"}';
select is((select name from public.clients where id = '00000000-0000-0000-0000-0000000000c5'), 'Budi S.', 'others cannot change or delete the client');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select * from public.clients', '42501', null, 'visitors who are not signed in cannot read clients');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a5","role":"authenticated"}';
delete from public.clients where id = '00000000-0000-0000-0000-0000000000c6';
select is(
  (select string_agg(row(name, client_id is null)::text, ' ' order by name) from public.projects),
  '("Aplikasi kasir",t) ("Toko online",t)', 'deleting a client keeps its projects, without a client'
);

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000a5';
select is((select count(*) from public.clients where user_id = '00000000-0000-0000-0000-0000000000a5'), 0::bigint, 'clients go with their account');

select * from finish();
rollback;
