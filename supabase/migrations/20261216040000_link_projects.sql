-- The keys include user_id so a row can only point to its owner's projects.
alter table public.projects add unique (user_id, id);

alter table public.transactions
  add column project_id uuid,
  add foreign key (user_id, project_id)
    references public.projects (user_id, id)
    on delete set null (project_id);

alter table public.meetings
  add column project_id uuid,
  add foreign key (user_id, project_id)
    references public.projects (user_id, id)
    on delete set null (project_id);

create index on public.transactions (user_id, project_id);
create index on public.meetings (user_id, project_id);

create view public.project_totals with (security_invoker = true) as
select
  project_id,
  coalesce(sum(amount) filter (where type = 'income'), 0) as income,
  coalesce(sum(amount) filter (where type = 'expense'), 0) as expense
from public.transactions
where project_id is not null
group by user_id, project_id;

revoke all on public.project_totals from anon, authenticated;
grant select on public.project_totals to authenticated;
