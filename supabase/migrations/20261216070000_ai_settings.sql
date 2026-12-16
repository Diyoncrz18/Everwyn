create table public.ai_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  base_url text not null check (base_url ~ '^https?://'),
  model text not null check (model <> ''),
  -- Encrypted by the app with AI_KEY_SECRET.
  api_key text
);

alter table public.ai_settings enable row level security;

create policy "Users manage their own AI settings" on public.ai_settings
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.ai_settings from anon;
grant select, insert, update, delete on public.ai_settings to authenticated;
