-- Row Level Security, limits and account deletion.
-- The browser talks to the database directly, so these rules are what keeps
-- one person's money data away from everyone else.

begin;

-- 1. Remove every existing policy on our tables. Policies add up (any one that
--    says yes wins), so a leftover "allow all" would defeat the new ones.
do $$
declare
  p record;
begin
  for p in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('transactions', 'accounts', 'goals', 'insights')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

alter table public.transactions enable row level security;
alter table public.accounts enable row level security;
alter table public.goals enable row level security;
alter table public.insights enable row level security;

-- 2. Signed-in users can only touch their own rows.
create policy "Own transactions" on public.transactions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Own accounts" on public.accounts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Own goals" on public.goals
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Insights can be read and added, not edited or deleted: the daily AI limit
-- counts these rows.
create policy "Read own insights" on public.insights
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Add own insights" on public.insights
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- Logged-out visitors have no reason to reach these tables at all.
revoke all on public.transactions, public.accounts, public.goals, public.insights
  from anon;

grant select, insert, update, delete
  on public.transactions, public.accounts, public.goals to authenticated;
grant select, insert on public.insights to authenticated;

-- The database sets the time, so a back-dated row can't dodge the daily limit.
create or replace function public.set_insight_created_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_at := now();
  return new;
end $$;

drop trigger if exists set_insight_created_at on public.insights;
create trigger set_insight_created_at
  before insert on public.insights
  for each row execute function public.set_insight_created_at();

-- 3. The same limits as the forms (src/lib/schemas.ts), so skipping the form
--    doesn't skip the rules. NOT VALID leaves rows saved before today alone.
alter table public.transactions
  drop constraint if exists transactions_limits,
  add constraint transactions_limits check (
    char_length(btrim(title)) between 1 and 80
    and amount > 0 and amount <= 999999999.99
    and type in ('income', 'expense')
    and char_length(btrim(category)) between 1 and 30
    and char_length(coalesce(note, '')) <= 300
  ) not valid;

alter table public.accounts
  drop constraint if exists accounts_limits,
  add constraint accounts_limits check (
    char_length(btrim(name)) between 1 and 60
    and type in ('bank', 'ewallet', 'cash', 'credit')
  ) not valid;

alter table public.goals
  drop constraint if exists goals_limits,
  add constraint goals_limits check (
    char_length(btrim(title)) between 1 and 80
    and char_length(btrim(category)) between 1 and 30
    and target_amount > 0 and target_amount <= 999999999.99
    and current_amount >= 0 and current_amount <= target_amount
  ) not valid;

alter table public.insights
  drop constraint if exists insights_limits,
  add constraint insights_limits check (pg_column_size(data) <= 20000) not valid;

-- 4. Every query filters by user, so index for that.
create index if not exists transactions_user_date_idx
  on public.transactions (user_id, date desc);
create index if not exists accounts_user_idx on public.accounts (user_id);
create index if not exists goals_user_idx on public.goals (user_id);
create index if not exists insights_user_created_idx
  on public.insights (user_id, created_at desc);

-- 5. Settings > Delete account. Runs with owner rights because users can't
--    touch auth.users, but it can only ever delete the person calling it.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  delete from public.insights where user_id = me;
  delete from public.transactions where user_id = me;
  delete from public.goals where user_id = me;
  delete from public.accounts where user_id = me;
  delete from auth.users where id = me;
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

commit;
