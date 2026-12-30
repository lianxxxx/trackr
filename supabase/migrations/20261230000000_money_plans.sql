-- Paydays, bills, utang and transfers for Trackr v2.
--
-- Only adds things. The Trackr that is live today keeps working after this
-- runs and before the new version is out. Running it twice changes nothing.
--
-- To undo it: supabase/undo/20261230000000_money_plans.sql

begin;

-- The app stays in use while this runs. Take both locks in the order a save
-- does, and give up after 5 seconds instead of making everyone wait. If it says
-- "lock timeout" or "deadlock", nothing changed: run it again.
set local lock_timeout = '5s';
lock table public.transactions, public.accounts in access exclusive mode;

-- 1. New columns on the old tables ------------------------------------------

-- Which accounts are for everyday spending. Credit cards never count, whatever
-- this says.
alter table public.accounts
  add column if not exists for_spending boolean not null default true;

-- 2. New tables --------------------------------------------------------------
-- The upper limits also keep out NaN, which Postgres sees as larger than any
-- number.

-- When the next pay comes and how much is set aside. One row per person.
create table if not exists public.money_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  pay_kind text not null,
  pay_day_1 smallint,
  pay_day_2 smallint,
  pay_weekday smallint,
  until_date date,
  set_aside numeric(11, 2) not null default 0,
  created_at timestamptz not null default now(),
  constraint money_settings_limits check (
    set_aside >= 0 and set_aside <= 999999999.99
    and coalesce(case pay_kind
      when 'twice-monthly' then
        pay_day_1 between 1 and 31 and pay_day_2 between 1 and 31
        and pay_day_1 <> pay_day_2
      when 'monthly' then pay_day_1 between 1 and 31
      when 'weekly' then pay_weekday between 0 and 6
      when 'until' then until_date between '2000-01-01' and '2100-01-01'
    end, false)
  )
);

-- due_date is the next unpaid one. due_day keeps the 31st through February.
create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  amount numeric(11, 2) not null,
  repeat text not null,
  due_date date not null,
  due_day smallint not null,
  account_id uuid references public.accounts (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint bills_limits check (
    char_length(btrim(title)) between 1 and 80
    and amount > 0 and amount <= 999999999.99
    and repeat in ('weekly', 'monthly', 'yearly')
    and due_day between 1 and 31
    and due_date between '2000-01-01' and '2100-01-01'
  )
);

-- Money moved between two of your own accounts. Never income or spending.
create table if not exists public.transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  from_account uuid references public.accounts (id) on delete set null,
  to_account uuid references public.accounts (id) on delete set null,
  amount numeric(11, 2) not null,
  fee numeric(11, 2) not null default 0,
  date date not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  constraint transfers_limits check (
    amount > 0 and amount <= 999999999.99
    and fee >= 0 and fee <= 999999999.99
    and from_account <> to_account
    and date between '2000-01-01' and '2100-01-01'
    and char_length(note) <= 300
  )
);

-- Utang, both ways. Lending and borrowing are never income or spending.
-- Without an account, it is only a reminder and moves no balance.
create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  person text not null,
  direction text not null,
  amount numeric(11, 2) not null,
  date date not null,
  due_date date,
  note text not null default '',
  account_id uuid references public.accounts (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint loans_limits check (
    char_length(btrim(person)) between 1 and 60
    and direction in ('owed_to_me', 'i_owe')
    and amount > 0 and amount <= 999999999.99
    and date between '2000-01-01' and '2100-01-01'
    and (due_date is null or due_date between '2000-01-01' and '2100-01-01')
    and char_length(note) <= 300
  )
);

-- direction is copied from the loan, so a balance can still be put back while
-- the loan itself is being deleted.
create table if not exists public.loan_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  loan_id uuid not null references public.loans (id) on delete cascade,
  direction text not null default '',
  amount numeric(11, 2) not null,
  date date not null,
  account_id uuid references public.accounts (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint loan_payments_limits check (
    amount > 0 and amount <= 999999999.99
    and direction in ('owed_to_me', 'i_owe')
    and date between '2000-01-01' and '2100-01-01'
  )
);

-- What a transaction paid for. bill_due is the due date it settled, bill_next
-- the one the bill moved to. The unique index makes "Bayad na" count once.
alter table public.transactions
  add column if not exists bill_id uuid
    references public.bills (id) on delete set null,
  add column if not exists bill_due date,
  add column if not exists bill_next date,
  add column if not exists transfer_id uuid
    references public.transfers (id) on delete cascade;

create unique index if not exists transactions_bill_once_idx
  on public.transactions (bill_id, bill_due) where bill_id is not null;
create index if not exists transactions_transfer_idx
  on public.transactions (transfer_id) where transfer_id is not null;

create index if not exists bills_user_idx on public.bills (user_id, due_date);
create index if not exists bills_account_idx on public.bills (account_id);
create index if not exists transfers_user_idx
  on public.transfers (user_id, date desc);
create index if not exists transfers_from_idx on public.transfers (from_account);
create index if not exists transfers_to_idx on public.transfers (to_account);
create index if not exists loans_user_idx on public.loans (user_id, date desc);
create index if not exists loans_account_idx on public.loans (account_id);
create index if not exists loan_payments_user_idx
  on public.loan_payments (user_id);
create index if not exists loan_payments_loan_idx
  on public.loan_payments (loan_id);
create index if not exists loan_payments_account_idx
  on public.loan_payments (account_id);

-- 3. Who can touch what ------------------------------------------------------

alter table public.money_settings enable row level security;
alter table public.bills enable row level security;
alter table public.transfers enable row level security;
alter table public.loans enable row level security;
alter table public.loan_payments enable row level security;

-- Supabase opens new tables to everyone by default, so close them first.
-- Amounts and accounts that already moved money can't be edited: delete the
-- row and add it again, so the balance always follows.
revoke all on public.money_settings, public.bills, public.transfers,
  public.loans, public.loan_payments from public, anon, authenticated;
grant select, insert, update, delete
  on public.money_settings, public.bills to authenticated;
grant select, insert, delete
  on public.transfers, public.loans, public.loan_payments to authenticated;
grant update (person, due_date, note) on public.loans to authenticated;

drop policy if exists "Own money settings" on public.money_settings;
create policy "Own money settings" on public.money_settings
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Rows can only point at your own accounts, bills, loans and transfers.
drop policy if exists "Own bills" on public.bills;
create policy "Own bills" on public.bills
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (account_id is null or exists (
      select 1 from public.accounts a
      where a.id = account_id and a.user_id = (select auth.uid())
    ))
  );

-- A new transfer needs both accounts. One can go missing later, when the
-- account is deleted.
drop policy if exists "Own transfers" on public.transfers;
create policy "Own transfers" on public.transfers
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.accounts a
      where a.id = from_account and a.user_id = (select auth.uid())
    )
    and exists (
      select 1 from public.accounts a
      where a.id = to_account and a.user_id = (select auth.uid())
    )
  );

drop policy if exists "Own loans" on public.loans;
create policy "Own loans" on public.loans
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (account_id is null or exists (
      select 1 from public.accounts a
      where a.id = account_id and a.user_id = (select auth.uid())
    ))
  );

drop policy if exists "Own loan payments" on public.loan_payments;
create policy "Own loan payments" on public.loan_payments
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.loans l
      where l.id = loan_id and l.user_id = (select auth.uid())
    )
    and (account_id is null or exists (
      select 1 from public.accounts a
      where a.id = account_id and a.user_id = (select auth.uid())
    ))
  );

-- On top of "Own transactions": restrictive policies must also say yes.
drop policy if exists "Link own bills and transfers" on public.transactions;
create policy "Link own bills and transfers" on public.transactions
  as restrictive for all to authenticated
  using (true)
  with check (
    (bill_id is null or exists (
      select 1 from public.bills b
      where b.id = bill_id and b.user_id = (select auth.uid())
    ))
    and (transfer_id is null or exists (
      select 1 from public.transfers t
      where t.id = transfer_id and t.user_id = (select auth.uid())
    ))
  );

-- 4. Balances follow transfers and utang -------------------------------------

create or replace function public.sync_transfer()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  t public.transfers := case when tg_op = 'DELETE' then old else new end;
  sign int := case when tg_op = 'DELETE' then -1 else 1 end;
begin
  update public.accounts
  set balance = coalesce(balance, 0)
    + sign * case when id = t.to_account then t.amount else -t.amount end
  where id in (t.from_account, t.to_account) and user_id = t.user_id;

  -- The fee is the only part that is spending. It goes away with the transfer.
  if tg_op = 'INSERT' and new.fee > 0 then
    insert into public.transactions
      (user_id, title, amount, type, category, date, note, account_id, transfer_id)
    values
      (new.user_id, 'Transfer fee', new.fee, 'expense', 'Fees', new.date, '',
       new.from_account, new.id);
  end if;
  return null;
end $$;

drop trigger if exists sync_transfer on public.transfers;
create trigger sync_transfer
  after insert or delete on public.transfers
  for each row execute function public.sync_transfer();

-- Lending takes money out of the account. Borrowing puts money in.
create or replace function public.sync_loan()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  l public.loans := case when tg_op = 'DELETE' then old else new end;
  sign int := case when tg_op = 'DELETE' then -1 else 1 end;
begin
  update public.accounts
  set balance = coalesce(balance, 0)
    + sign * case when l.direction = 'i_owe' then l.amount else -l.amount end
  where id = l.account_id and user_id = l.user_id;
  return null;
end $$;

drop trigger if exists sync_loan on public.loans;
create trigger sync_loan
  after insert or delete on public.loans
  for each row execute function public.sync_loan();

-- Two phones can't pay back more than what is left: the loan is locked while
-- the payments are added up.
create or replace function public.check_loan_payment()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  l public.loans;
  paid numeric;
begin
  select * into l from public.loans
  where id = new.loan_id and user_id = new.user_id
  for update;
  if not found then
    raise exception 'Loan not found' using errcode = '42501';
  end if;
  new.direction := l.direction;
  -- Sent again after a lost connection: let the primary key say so.
  if exists (select 1 from public.loan_payments p where p.id = new.id) then
    return new;
  end if;
  select coalesce(sum(p.amount), 0) into paid
  from public.loan_payments p where p.loan_id = l.id;
  if paid + new.amount > l.amount then
    raise exception 'More than what is left' using errcode = '23514';
  end if;
  return new;
end $$;

drop trigger if exists check_loan_payment on public.loan_payments;
create trigger check_loan_payment
  before insert on public.loan_payments
  for each row execute function public.check_loan_payment();

create or replace function public.sync_loan_payment()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  p public.loan_payments := case when tg_op = 'DELETE' then old else new end;
  sign int := case when tg_op = 'DELETE' then -1 else 1 end;
begin
  update public.accounts
  set balance = coalesce(balance, 0)
    + sign * case when p.direction = 'owed_to_me' then p.amount else -p.amount end
  where id = p.account_id and user_id = p.user_id;
  return null;
end $$;

drop trigger if exists sync_loan_payment on public.loan_payments;
create trigger sync_loan_payment
  after insert or delete on public.loan_payments
  for each row execute function public.sync_loan_payment();

-- 5. Paying a bill -----------------------------------------------------------

-- The due date after a payment. The same rule as dueAfterPaying() in
-- src/lib/schedule.ts: a bill missed many times catches up to today.
create or replace function public.bill_due_after(
  p_repeat text, p_due date, p_due_day int, p_today date
)
returns date
language plpgsql
immutable
set search_path = ''
as $$
declare
  due date := p_due;
  month date;
begin
  loop
    if p_repeat = 'weekly' then
      due := due + 7;
    else
      month := (date_trunc('month', due::timestamp)
        + case when p_repeat = 'monthly' then interval '1 month'
               else interval '1 year' end)::date;
      due := month - 1
        + least(p_due_day, extract(day from month + interval '1 month - 1 day')::int);
    end if;
    exit when coalesce(due >= p_today, true);
  end loop;
  return due;
end $$;

revoke all on function public.bill_due_after(text, date, int, date)
  from public, anon;
grant execute on function public.bill_due_after(text, date, int, date)
  to authenticated;

-- "Bayad na": records the expense and moves the due date in one go. p_due is
-- the due date on the screen, so a second tap, or a second phone, finds a bill
-- that already moved on and does nothing. Returns whether this call paid it.
create or replace function public.pay_bill(
  p_bill uuid, p_due date, p_account uuid, p_amount numeric, p_date date,
  p_id uuid default gen_random_uuid()
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  b public.bills;
  next_due date;
begin
  select * into b from public.bills
  where id = p_bill and user_id = (select auth.uid())
  for update;
  if not found then
    raise exception 'Bill not found' using errcode = '42501';
  end if;
  -- Sent again after a lost answer: keep the one payment, with what was typed last.
  update public.transactions
  set amount = p_amount, date = p_date, account_id = p_account
  where id = p_id and bill_id = b.id;
  if found then
    return true;
  end if;
  if b.due_date is distinct from p_due then
    return false;
  end if;
  next_due := public.bill_due_after(b.repeat, b.due_date, b.due_day, p_date);
  -- The date was set back by hand to one that is already paid. Move on without
  -- a second payment.
  if exists (
    select 1 from public.transactions where bill_id = b.id and bill_due = b.due_date
  ) then
    update public.bills set due_date = next_due where id = b.id;
    return false;
  end if;
  insert into public.transactions
    (id, user_id, title, amount, type, category, date, note, account_id, bill_id, bill_due,
     bill_next)
  values
    (p_id, b.user_id, b.title, p_amount, 'expense', 'Bills', p_date, '',
     p_account, b.id, b.due_date, next_due);
  update public.bills set due_date = next_due where id = b.id;
  return true;
end $$;

revoke all on function public.pay_bill(uuid, date, uuid, numeric, date, uuid)
  from public, anon;
grant execute on function public.pay_bill(uuid, date, uuid, numeric, date, uuid)
  to authenticated;

-- A weekly bill moves its date but has no day of the month. When it turns monthly
-- or yearly, take the day from the date it has now, not from an old screen.
create or replace function public.bill_day()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.due_date = old.due_date then
    new.due_day := extract(day from new.due_date)::int;
  end if;
  return new;
end $$;

drop trigger if exists bill_day on public.bills;
create trigger bill_day
  before update of repeat on public.bills
  for each row when (old.repeat = 'weekly' and new.repeat <> 'weekly')
  execute function public.bill_day();

-- Deleting the payment makes the bill unpaid again, unless the bill was changed
-- or paid again since.
create or replace function public.unpay_bill()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.bills
  set due_date = old.bill_due
  where id = old.bill_id
    and user_id = old.user_id
    and due_date = old.bill_next;
  return null;
end $$;

-- Triggers run by name. This one goes before sync_account_balance, so the bill is
-- locked before the account, the same order as pay_bill.
drop trigger if exists a_unpay_bill on public.transactions;
create trigger a_unpay_bill
  after delete on public.transactions
  for each row when (old.bill_id is not null and old.bill_due is not null)
  execute function public.unpay_bill();

-- 6. Delete account ----------------------------------------------------------

-- The same function as before, with the new tables.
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
  delete from public.transfers where user_id = me;
  delete from public.loan_payments where user_id = me;
  delete from public.loans where user_id = me;
  delete from public.bills where user_id = me;
  delete from public.money_settings where user_id = me;
  delete from public.goals where user_id = me;
  delete from public.accounts where user_id = me;
  delete from auth.users where id = me;
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Tell the Supabase API about the new tables and functions.
notify pgrst, 'reload schema';

commit;
