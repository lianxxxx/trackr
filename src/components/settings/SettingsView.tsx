"use client";

import Link from "next/link";
import { useState } from "react";
import {
  TbCalendarDollar,
  TbChevronRight,
  TbCurrencyPeso,
  TbDeviceMobile,
  TbDownload,
  TbLanguage,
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
import LanguageSwitch from "@/components/ui/LanguageSwitch";
import PageHeader from "@/components/ui/PageHeader";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { useAccounts } from "@/hooks/useAccounts";
import { useBills } from "@/hooks/useBills";
import { useLoans } from "@/hooks/useLoans";
import { useMoneySettings } from "@/hooks/useMoneySettings";
import { useTransactions } from "@/hooks/useTransactions";
import { useTransfers } from "@/hooks/useTransfers";
import { useCopy } from "@/hooks/useCopy";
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
  const copy = useCopy();
  const t = copy.settings;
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
      ...transactions.map((x) => [
        x.date,
        x.title,
        x.type,
        x.category,
        x.amount,
        accounts.find((a) => a.id === x.accountId)?.name ?? "",
        x.note,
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
      <PageHeader title={t.title} description={t.intro} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Group title={t.profile}>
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
            <RowText title={t.changePassword} />
            {chevron}
          </button>
        </Group>

        <Group title={t.money}>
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
              detail={t.moneyHint}
            />
            {chevron}
          </button>
        </Group>

        <Group title={t.preferences}>
          <div className={rowLayout}>
            <IconTile>
              <TbMoon size={18} />
            </IconTile>
            <RowText title={copy.ui.dark} />
            <ThemeToggle />
          </div>
          <div className={rowLayout}>
            <IconTile>
              <TbLanguage size={18} />
            </IconTile>
            <RowText title={copy.ui.language} detail="English / Filipino" />
            <LanguageSwitch />
          </div>
          <div className={rowLayout}>
            <IconTile>
              <TbDeviceMobile size={18} />
            </IconTile>
            <RowText
              title={t.homeScreen}
              detail={t.homeScreenHint}
            />
          </div>
          <div className={rowLayout}>
            <IconTile>
              <TbCurrencyPeso size={18} />
            </IconTile>
            <RowText title={t.currency} detail={t.peso} />
          </div>
        </Group>

        <Group title={t.data}>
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
              title={t.export}
              detail={t.exportHint}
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
              title={t.exportPlans}
              detail={t.exportPlansHint}
            />
          </button>
          <Link href="/privacy" className={`${rowAction} ${rowHover}`}>
            <IconTile>
              <TbShieldCheck size={18} />
            </IconTile>
            <RowText
              title={t.privacy}
              detail={t.privacyHint}
            />
            {chevron}
          </Link>
        </Group>

        <Group title={t.account}>
          <button
            type="button"
            onClick={() => setOpen("logout")}
            className={`${rowAction} ${rowDanger}`}
          >
            <IconTile tone="red">
              <TbLogout size={18} />
            </IconTile>
            <RowText title={copy.logout.button} />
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
              title={t.delete}
              detail={t.deleteHint}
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
