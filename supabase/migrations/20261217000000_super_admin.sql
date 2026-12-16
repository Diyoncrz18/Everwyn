-- Not reachable through the API, so only the SQL Editor can appoint someone.
create schema private;

create table private.super_admin (
  -- A primary key that can only be true: the table holds one row at most.
  only_one boolean primary key default true check (only_one),
  user_id uuid not null references auth.users (id) on delete restrict
);

create function public.is_super_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select from private.super_admin where user_id = (select auth.uid()))
$$;

create function private.require_super_admin() returns void
language plpgsql stable set search_path = ''
as $$
begin
  if not public.is_super_admin() then
    raise exception 'Hanya super admin yang boleh mengelola pengguna.' using errcode = '42501';
  end if;
end
$$;

create function public.list_users()
returns table (
  id uuid, email text, display_name text, full_name text, providers text[],
  status text, created_at timestamptz, last_sign_in_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_super_admin();
  return query
  select
    u.id, u.email::text,
    -- People can store any text here themselves, so a huge name must not fill the page.
    left(u.raw_user_meta_data ->> 'display_name', 80), left(u.raw_user_meta_data ->> 'full_name', 80),
    array(select i.provider from auth.identities i where i.user_id = u.id order by 1),
    case
      when u.banned_until > now() then 'blocked'
      when u.email_confirmed_at is null then 'unconfirmed'
      else 'active'
    end,
    u.created_at, u.last_sign_in_at
  from auth.users u
  order by u.created_at desc, u.id;
end
$$;

create function public.set_user_blocked(target uuid, blocked boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_super_admin();
  if target = auth.uid() then
    raise exception 'Akun super admin tidak bisa diblokir.';
  end if;
  -- Not 'infinity': Supabase Auth cannot read it and every login of that account fails.
  update auth.users
    set banned_until = case when blocked then now() + interval '100 years' end
    where id = target;
  if not found then raise exception 'Akun tidak ditemukan.'; end if;
  if blocked then delete from auth.sessions where user_id = target; end if;
end
$$;

-- Everything a user owns references auth.users with "on delete cascade".
create function public.delete_user(target uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_super_admin();
  if target = auth.uid() then
    raise exception 'Akun super admin tidak bisa dihapus.';
  end if;
  delete from auth.users where id = target;
  if not found then raise exception 'Akun tidak ditemukan.'; end if;
end
$$;

revoke all on function
  public.is_super_admin, public.list_users, public.set_user_blocked, public.delete_user
  from public, anon;
grant execute on function
  public.is_super_admin, public.list_users, public.set_user_blocked, public.delete_user
  to authenticated;
