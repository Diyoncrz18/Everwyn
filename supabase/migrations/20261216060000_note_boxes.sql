create table public.note_boxes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (name <> ''),
  icon text not null default 'lightbulb',
  color text not null default 'gray' check (color in ('gray', 'amber', 'rose', 'teal', 'blue')),
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

alter table public.note_boxes enable row level security;

create policy "Users manage their own note boxes" on public.note_boxes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.note_boxes from anon;
grant select, insert, update, delete on public.note_boxes to authenticated;

-- The key includes user_id so a note can only go in its owner's boxes.
-- Notes outlive their box, and existing notes start without one.
alter table public.notes
  add column box_id uuid,
  add column tags text[] not null default '{}',
  add column pinned boolean not null default false,
  add column archived boolean not null default false,
  add foreign key (user_id, box_id)
    references public.note_boxes (user_id, id)
    on delete set null (box_id);

create index on public.notes (user_id, box_id);
