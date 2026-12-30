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
import IconTile from "@/components/ui/IconTile";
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
      <h2 className="font-serif text-lg px-5 pt-4 pb-1">{title}</h2>
      <div className="divide-y divide-rule">
        {children}
      </div>
    </section>
  );
}

const rowLayout = "flex items-center gap-3 w-full px-5 py-4 text-left";
const rowAction = `${rowLayout} cursor-pointer transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-link disabled:opacity-50 disabled:cursor-not-allowed`;
const rowHover = "hover:bg-well/50";
const rowDanger =
  "text-bad hover:bg-well/50";

function RowText({ title, detail }: { title: string; detail?: string }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-medium wrap-anywhere">{title}</span>
      {detail && (
        <span className={`block text-xs wrap-anywhere ${muted}`}>{detail}</span>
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
      `trackr-bills-debts-transfers-${todayISO()}.csv`,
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
            <IconTile>
              <TbUser size={18} />
            </IconTile>
            <RowText title={displayName} detail={user.email} />
            {chevron}
          </button>
          <button
            type="button"
            onClick={() => setOpen("password")}
            className={`${rowAction} ${rowHover}`}
          >
            <IconTile>
              <TbLock size={18} />
            </IconTile>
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
            <IconTile>
              <TbCalendarDollar size={18} />
            </IconTile>
            <RowText
              title={copy.setup.edit}
              detail="Your payday, savings set aside, and spending accounts"
            />
            {chevron}
          </button>
        </Group>

        <Group title="Preferences">
          <div className={rowLayout}>
            <IconTile>
              <TbMoon size={18} />
            </IconTile>
            <RowText title="Dark mode" />
            <ThemeToggle />
          </div>
          <div className={rowLayout}>
            <IconTile>
              <TbDeviceMobile size={18} />
            </IconTile>
            <RowText
              title="Put Trackr on your home screen"
              detail="iPhone: Share in Safari, then Add to Home Screen. Android: the Chrome menu, then Add to Home screen."
            />
          </div>
          <div className={rowLayout}>
            <IconTile>
              <TbCurrencyPeso size={18} />
            </IconTile>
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
            <IconTile>
              <TbDownload size={18} />
            </IconTile>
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
            <IconTile>
              <TbDownload size={18} />
            </IconTile>
            <RowText
              title="Export bills, debts and transfers"
              detail="A CSV file with all three"
            />
          </button>
          <Link href="/privacy" className={`${rowAction} ${rowHover}`}>
            <IconTile>
              <TbShieldCheck size={18} />
            </IconTile>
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
            <IconTile tone="red">
              <TbLogout size={18} />
            </IconTile>
            <RowText title="Log out" />
          </button>
          <button
            type="button"
            onClick={() => setOpen("delete")}
            className={`${rowAction} ${rowDanger}`}
          >
            <IconTile tone="red">
              <TbTrash size={18} />
            </IconTile>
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
