-- Takes back 20261230000000_money_plans.sql. Use it only if something is wrong,
-- and only after a backup: it deletes every bill, utang and transfer.
--
-- Accounts, transactions, goals and insights stay. Balances stay as they are
-- on screen, including money that already moved between accounts.

begin;

drop trigger if exists a_unpay_bill on public.transactions;
drop policy if exists "Link own bills and transfers" on public.transactions;
drop index if exists public.transactions_bill_once_idx;
drop index if exists public.transactions_transfer_idx;
alter table public.transactions
  drop column if exists bill_id,
  drop column if exists bill_due,
  drop column if exists bill_next,
  drop column if exists transfer_id;

drop function if exists public.pay_bill(uuid, date, uuid, numeric, date, uuid);
drop table if exists public.loan_payments, public.loans, public.transfers,
  public.bills, public.money_settings;
drop function if exists public.unpay_bill();
drop function if exists public.bill_day();
drop function if exists public.sync_loan_payment();
drop function if exists public.check_loan_payment();
drop function if exists public.sync_loan();
drop function if exists public.sync_transfer();
drop function if exists public.bill_due_after(text, date, int, date);
alter table public.accounts drop column if exists for_spending;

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

notify pgrst, 'reload schema';

commit;
