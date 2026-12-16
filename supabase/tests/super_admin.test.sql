begin;
create extension if not exists pgtap with schema extensions;
select plan(28);

-- The seed appoints the demo account. Undone by the rollback at the end.
delete from private.super_admin;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', now()),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test', now()),
  ('00000000-0000-0000-0000-00000000000c', 'c@example.test', null);
update auth.users set raw_user_meta_data = jsonb_build_object('full_name', repeat('x', 500)) where email = 'c@example.test';
insert into auth.sessions (id, user_id) values (gen_random_uuid(), '00000000-0000-0000-0000-00000000000b');
insert into public.projects (user_id, name) values ('00000000-0000-0000-0000-00000000000b', 'x');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is(public.is_super_admin(), false, 'nobody is super admin until appointed');
select throws_ok('select * from public.list_users()', '42501', null, 'others cannot list users');
select throws_ok($$select public.set_user_blocked('00000000-0000-0000-0000-00000000000b', true)$$, '42501', null, 'others cannot block');
select throws_ok($$select public.delete_user('00000000-0000-0000-0000-00000000000b')$$, '42501', null, 'others cannot delete');
select throws_ok('select 1 from private.super_admin', '42501', null, 'others cannot see who is super admin');
select throws_ok(
  $$insert into private.super_admin (user_id) values ('00000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'others cannot appoint themselves'
);

reset role;
insert into private.super_admin (user_id) values ('00000000-0000-0000-0000-00000000000a');
select throws_ok(
  $$insert into private.super_admin (user_id) values ('00000000-0000-0000-0000-00000000000b')$$,
  '23505', null, 'there is only one super admin'
);
select throws_ok(
  $$insert into private.super_admin (only_one, user_id) values (false, '00000000-0000-0000-0000-00000000000b')$$,
  '23514', null, 'a second row cannot use false'
);
select throws_ok(
  $$insert into private.super_admin (only_one, user_id) values (null, '00000000-0000-0000-0000-00000000000b')$$,
  '23502', null, 'a second row cannot use null'
);
select throws_ok(
  $$delete from auth.users where id = '00000000-0000-0000-0000-00000000000a'$$,
  '23503', null, 'the super admin cannot be deleted from the dashboard either'
);

set local role authenticated;
select is(public.is_super_admin(), true, 'the appointed user is super admin');
select results_eq(
  $$select email, status from public.list_users() where email like '%@example.test' order by email$$,
  $$values ('a@example.test', 'active'), ('b@example.test', 'active'), ('c@example.test', 'unconfirmed')$$,
  'super admin sees every user'
);
select is((select length(full_name) from public.list_users() where email = 'c@example.test'), 80, 'long names are cut');
select throws_ok($$select public.set_user_blocked('00000000-0000-0000-0000-00000000000a', true)$$, 'P0001', null, 'super admin cannot block themselves');
select throws_ok($$select public.delete_user('00000000-0000-0000-0000-00000000000a')$$, 'P0001', null, 'super admin cannot delete themselves');
select throws_ok($$select public.set_user_blocked('00000000-0000-0000-0000-0000000000ff', true)$$, 'P0001', null, 'blocking an unknown user fails');
select throws_ok($$select public.delete_user('00000000-0000-0000-0000-0000000000ff')$$, 'P0001', null, 'deleting an unknown user fails');

select lives_ok($$select public.set_user_blocked('00000000-0000-0000-0000-00000000000b', true)$$, 'super admin can block');
select is((select status from public.list_users() where email = 'b@example.test'), 'blocked', 'a blocked user is shown as blocked');
reset role;
select is_empty($$select 1 from auth.sessions where user_id = '00000000-0000-0000-0000-00000000000b'$$, 'blocking ends all sessions');
select isnt(
  (select banned_until from auth.users where id = '00000000-0000-0000-0000-00000000000b'),
  'infinity', 'Supabase Auth cannot read infinity'
);
set local role authenticated;
select lives_ok($$select public.set_user_blocked('00000000-0000-0000-0000-00000000000b', false)$$, 'super admin can unblock');
select is((select status from public.list_users() where email = 'b@example.test'), 'active', 'an unblocked user is active again');
select lives_ok($$select public.delete_user('00000000-0000-0000-0000-00000000000b')$$, 'super admin can delete');
reset role;
select is_empty($$select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000b'$$, 'the account is gone');
select is_empty($$select 1 from public.projects where user_id = '00000000-0000-0000-0000-00000000000b'$$, 'and so is its data');

set local role anon;
select throws_ok('select * from public.list_users()', '42501', null, 'anonymous cannot list users');
select throws_ok('select public.is_super_admin()', '42501', null, 'anonymous cannot call the check');

select * from finish();
rollback;
