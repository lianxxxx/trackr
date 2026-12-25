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

export function applyFilters(transactions: Transaction[], f: Filters) {
  const search = f.search.trim().toLowerCase();
  return transactions.filter(
    (t) =>
      (!f.type || t.type === f.type) &&
      (!f.category || t.category === f.category) &&
      (!f.account || t.accountId === f.account) &&
      (!search ||
        [t.title, t.category, t.note].some((text) =>
          text.toLowerCase().includes(search),
        )),
  );
}

const control =
  "rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-base sm:text-sm py-2 outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400";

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
  const set = (changes: Partial<Filters>) =>
    onChange({ ...filters, ...changes });
  const select = `${control} px-3 min-w-0 flex-1 lg:flex-none lg:max-w-44 cursor-pointer`;

  return (
    <search className="flex flex-col lg:flex-row gap-2 mb-4">
      <div className="relative flex-1">
        <TbSearch
          size={16}
          aria-hidden
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400"
        />
        <input
          type="search"
          aria-label="Search transactions"
          placeholder="Search title, category or note"
          value={filters.search}
          onChange={(e) => set({ search: e.target.value })}
          className={`${control} w-full pl-10 pr-4 placeholder:text-slate-500 dark:placeholder:text-slate-400`}
        />
      </div>
      <div className="flex gap-2">
        <select
          aria-label="Type"
          value={filters.type}
          onChange={(e) => set({ type: e.target.value })}
          className={select}
        >
          <option value="">Type</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
        </select>
        <select
          aria-label="Category"
          value={filters.category}
          onChange={(e) => set({ category: e.target.value })}
          className={select}
        >
          <option value="">Category</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {accounts.length > 0 && (
          <select
            aria-label="Account"
            value={filters.account}
            onChange={(e) => set({ account: e.target.value })}
            className={select}
          >
            <option value="">Account</option>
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
