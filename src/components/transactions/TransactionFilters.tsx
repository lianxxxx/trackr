import { useCopy } from "@/hooks/useCopy";
import { TbSearch } from "react-icons/tb";
import type { Account, Transaction } from "@/lib/types";

export interface Filters {
  search: string;
  type: string;
  category: string;
  account: string;
}

export const NO_FILTERS: Filters = {
  search: "",
  type: "",
  category: "",
  account: "",
};

/** The dropdowns. The search is done by findEntries. */
export function applyFilters(transactions: Transaction[], f: Filters) {
  return transactions.filter(
    (t) =>
      (!f.type || t.type === f.type) &&
      (!f.category || t.category === f.category) &&
      (!f.account || t.accountId === f.account),
  );
}

const control =
  "min-h-11 rounded-full border border-rule bg-field text-base text-ink sm:text-sm outline-link focus-visible:outline-2";

export default function TransactionFilters({
  filters,
  categories,
  accounts,
  onChange,
}: {
  filters: Filters;
  categories: string[];
  accounts: Account[];
  onChange: (filters: Filters) => void;
}) {
  const copy = useCopy();
  const set = (changes: Partial<Filters>) =>
    onChange({ ...filters, ...changes });
  const select = `${control} px-3 min-w-24 flex-1 lg:flex-none lg:max-w-44 cursor-pointer`;

  return (
    <search className="flex flex-col lg:flex-row gap-2">
      <div className="relative flex-1">
        <TbSearch
          size={16}
          aria-hidden
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-soft"
        />
        <input
          type="search"
          aria-label={copy.list.search}
          placeholder={copy.list.search}
          value={filters.search}
          onChange={(e) => set({ search: e.target.value })}
          className={`${control} w-full pl-10 pr-4 placeholder:text-soft placeholder:opacity-100`}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <select
          aria-label={copy.list.type}
          value={filters.type}
          onChange={(e) => set({ type: e.target.value })}
          className={select}
        >
          <option value="">{copy.list.type}</option>
          <option value="expense">{copy.add.expense}</option>
          <option value="income">{copy.add.income}</option>
        </select>
        <select
          aria-label={copy.list.category}
          value={filters.category}
          onChange={(e) => set({ category: e.target.value })}
          className={select}
        >
          <option value="">{copy.list.category}</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {accounts.length > 0 && (
          <select
            aria-label={copy.list.accountFilter}
            value={filters.account}
            onChange={(e) => set({ account: e.target.value })}
            className={select}
          >
            <option value="">{copy.list.account}</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        )}
      </div>
    </search>
  );
}
