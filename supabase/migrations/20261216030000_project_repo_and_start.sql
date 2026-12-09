alter table public.projects
  -- "owner/name", so the app always builds the link to github.com itself.
  add column github_repo text check (github_repo ~ '^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$'),
  add column start_date date,
  add constraint projects_dates_in_order check (due_date >= start_date);
