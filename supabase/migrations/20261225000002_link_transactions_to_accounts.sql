-- A transaction can point to the account it came from or went to, and that
-- account's balance follows it. Existing transactions stay unlinked, so no
-- current balance changes.

begin;

alter table public.transactions
  add column if not exists account_id uuid
  references public.accounts (id) on delete set null;

create index if not exists transactions_account_idx
  on public.transactions (account_id);

-- You can only link to an account that is yours.
drop policy if exists "Own transactions" on public.transactions;
create policy "Own transactions" on public.transactions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      account_id is null
      or exists (
        select 1 from public.accounts a
        where a.id = account_id and a.user_id = (select auth.uid())
      )
    )
  );

-- Undo the old amount, then apply the new one. Doing this in the database keeps
-- the balance right for edits, bulk deletes and two devices at once.
create or replace function public.sync_account_balance()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op in ('UPDATE', 'DELETE') and old.account_id is not null then
    update public.accounts
    set balance = coalesce(balance, 0)
      - case when old.type = 'income' then old.amount else -old.amount end
    where id = old.account_id and user_id = old.user_id;
  end if;
  if tg_op in ('INSERT', 'UPDATE') and new.account_id is not null then
    update public.accounts
    set balance = coalesce(balance, 0)
      + case when new.type = 'income' then new.amount else -new.amount end
    where id = new.account_id and user_id = new.user_id;
  end if;
  return null;
end $$;

drop trigger if exists sync_account_balance on public.transactions;
create trigger sync_account_balance
  after insert or delete or update of amount, type, account_id
  on public.transactions
  for each row execute function public.sync_account_balance();

commit;
