"use client";

import Link from "next/link";
import { useState } from "react";
import {
  TbCalendarDollar,
  TbChevronRight,
  TbCurrencyPeso,
  TbDeviceMobile,
  TbDownload,
  TbLock,
  TbLogout,
  TbMoon,
  TbShieldCheck,
  TbTrash,
  TbUser,
} from "react-icons/tb";
import { MoneySetupModal } from "@/components/home/MoneySetup";
import {
  DeleteAccountModal,
  NameModal,
  PasswordModal,
} from "@/components/settings/SettingsModals";
import LogoutDialog from "@/components/layout/LogoutDialog";
import PageHeader from "@/components/ui/PageHeader";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { useAccounts } from "@/hooks/useAccounts";
import { useBills } from "@/hooks/useBills";
import { useLoans } from "@/hooks/useLoans";
import { useMoneySettings } from "@/hooks/useMoneySettings";
import { useTransactions } from "@/hooks/useTransactions";
import { useTransfers } from "@/hooks/useTransfers";
import { copy } from "@/lib/copy";
import { downloadCsv, planRows } from "@/lib/csv";
import { todayISO } from "@/lib/dates";
import { card, muted } from "@/lib/styles";

function Group({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`${card} overflow-hidden`}>
      <h2 className="font-serif text-xl px-5 pt-4 pb-1">{title}</h2>
      <div className="divide-y divide-rule">
        {children}
      </div>
    </section>
  );
}

const rowLayout = "flex items-center gap-4 w-full px-5 py-4 text-left";
const rowAction = `${rowLayout} cursor-pointer transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-link disabled:opacity-50 disabled:cursor-not-allowed`;
const rowHover = "hover:bg-well/50";
const rowDanger =
  "text-bad hover:bg-well/50";

function RowText({ title, detail }: { title: string; detail?: string }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block font-medium wrap-anywhere">{title}</span>
      {detail && (
        <span className={`block text-sm wrap-anywhere ${muted}`}>{detail}</span>
      )}
    </span>
  );
}

const chevron = (
  <TbChevronRight size={18} className={`shrink-0 ${muted}`} aria-hidden />
);

export default function SettingsView() {
  const { user, displayName } = useAuth();
  const { transactions, loading } = useTransactions();
  const { accounts, ...accountsQuery } = useAccounts();
  const money = useMoneySettings();
  const [open, setOpen] = useState<
    "money" | "name" | "password" | "logout" | "delete" | null
  >(null);
  const close = () => setOpen(null);

  const exportTransactions = () =>
    downloadCsv(`trackr-transactions-${todayISO()}.csv`, [
      ["Date", "Title", "Type", "Category", "Amount", "Account", "Note"],
      ...transactions.map((t) => [
        t.date,
        t.title,
        t.type,
        t.category,
        t.amount,
        accounts.find((a) => a.id === t.accountId)?.name ?? "",
        t.note,
      ]),
    ]);

  const { bills, ...billsQuery } = useBills();
  const { transfers, ...transfersQuery } = useTransfers();
  const { loans, ...loansQuery } = useLoans();
  // A file with something missing is worse than no file.
  const incomplete = [billsQuery, transfersQuery, loansQuery, accountsQuery].some(
    (q) => q.loading || q.failed,
  );
  const planCount = bills.length + transfers.length + loans.length;
  const exportPlans = () =>
    downloadCsv(
      `trackr-bills-utang-transfers-${todayISO()}.csv`,
      planRows({ bills, transfers, loans, accounts }),
    );

  return (
    <div>
      <PageHeader title="Settings" description="Your profile and your data." />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Group title="Profile">
          <button
            type="button"
            onClick={() => setOpen("name")}
            className={`${rowAction} ${rowHover}`}
          >
            <TbUser size={22} aria-hidden className="shrink-0 text-soft" />
            <RowText title={displayName} detail={user.email} />
            {chevron}
          </button>
          <button
            type="button"
            onClick={() => setOpen("password")}
            className={`${rowAction} ${rowHover}`}
          >
            <TbLock size={22} aria-hidden className="shrink-0 text-soft" />
            <RowText title="Change password" />
            {chevron}
          </button>
        </Group>

        <Group title="Your money">
          <button
            type="button"
            disabled={
              money.loading || money.failed || accountsQuery.loading || accountsQuery.failed
            }
            onClick={() => setOpen("money")}
            className={`${rowAction} ${rowHover}`}
          >
            <TbCalendarDollar size={22} aria-hidden className="shrink-0 text-soft" />
            <RowText
              title={copy.setup.edit}
              detail="Your payday, savings set aside, and spending accounts"
            />
            {chevron}
          </button>
        </Group>

        <Group title="Preferences">
          <div className={rowLayout}>
            <TbMoon size={22} aria-hidden className="shrink-0 text-soft" />
            <RowText title="Dark mode" />
            <ThemeToggle />
          </div>
          <div className={rowLayout}>
            <TbDeviceMobile size={22} aria-hidden className="shrink-0 text-soft" />
            <RowText
              title="Put Trackr on your home screen"
              detail="iPhone: Share in Safari, then Add to Home Screen. Android: the Chrome menu, then Add to Home screen."
            />
          </div>
          <div className={rowLayout}>
            <TbCurrencyPeso size={22} aria-hidden className="shrink-0 text-soft" />
            <RowText title="Currency" detail="Philippine peso (₱)" />
          </div>
        </Group>

        <Group title="Your data">
          <button
            type="button"
            disabled={
              loading ||
              accountsQuery.loading ||
              accountsQuery.failed ||
              transactions.length === 0
            }
            onClick={exportTransactions}
            className={`${rowAction} ${rowHover}`}
          >
            <TbDownload size={22} aria-hidden className="shrink-0 text-soft" />
            <RowText
              title="Export transactions"
              detail="A CSV file for Excel or Google Sheets"
            />
          </button>
          <button
            type="button"
            disabled={planCount === 0 || incomplete}
            onClick={exportPlans}
            className={`${rowAction} ${rowHover}`}
          >
            <TbDownload size={22} aria-hidden className="shrink-0 text-soft" />
            <RowText
              title="Export bills, utang and transfers"
              detail="A CSV file with all three"
            />
          </button>
          <Link href="/privacy" className={`${rowAction} ${rowHover}`}>
            <TbShieldCheck size={22} aria-hidden className="shrink-0 text-soft" />
            <RowText
              title="Privacy"
              detail="What Trackr keeps and what it doesn't"
            />
            {chevron}
          </Link>
        </Group>

        <Group title="Account">
          <button
            type="button"
            onClick={() => setOpen("logout")}
            className={`${rowAction} ${rowDanger}`}
          >
            <TbLogout size={22} aria-hidden className="shrink-0" />
            <RowText title="Log out" />
          </button>
          <button
            type="button"
            onClick={() => setOpen("delete")}
            className={`${rowAction} ${rowDanger}`}
          >
            <TbTrash size={22} aria-hidden className="shrink-0" />
            <RowText
              title="Delete account"
              detail="Removes your login and all your data"
            />
          </button>
        </Group>
      </div>

      {open === "money" && (
        <MoneySetupModal
          settings={money.settings}
          accounts={accounts}
          onClose={close}
        />
      )}
      {open === "name" && <NameModal onClose={close} />}
      {open === "password" && <PasswordModal onClose={close} />}
      {open === "delete" && <DeleteAccountModal onClose={close} />}
      {open === "logout" && <LogoutDialog onClose={close} />}
    </div>
  );
}
