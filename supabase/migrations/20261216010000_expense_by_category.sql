create function public.expense_by_category(from_date date, to_date date)
returns table (category text, total numeric)
language sql stable security invoker set search_path = ''
as $$
  select coalesce(t.category, 'Tanpa kategori'), sum(t.amount)
  from public.transactions t
  where t.type = 'expense' and t.occurred_on between from_date and to_date
  group by 1
  order by 2 desc, 1
$$;

revoke all on function public.expense_by_category from public, anon;
grant execute on function public.expense_by_category to authenticated;
