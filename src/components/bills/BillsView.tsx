"use client";

import { useState } from "react";
import { TbCalendarDown } from "react-icons/tb";
import BillModal from "@/components/bills/BillModal";
import PayBillModal from "@/components/bills/PayBillModal";
import s from "@/components/home/money.module.css";
import ActionMenu from "@/components/ui/ActionMenu";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import ErrorFallback from "@/components/ui/ErrorFallback";
import PageSkeleton from "@/components/ui/PageSkeleton";
import { useAccounts } from "@/hooks/useAccounts";
import { useBills } from "@/hooks/useBills";
import { useMoneySettings } from "@/hooks/useMoneySettings";
import { useToday } from "@/hooks/useToday";
import { billsCalendar } from "@/lib/calendar";
import { copy } from "@/lib/copy";
import { downloadFile } from "@/lib/csv";
import { formatShortDate } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import { periodEnd, type Bill } from "@/lib/schedule";

const t = copy.bills;

export default function BillsView() {
  const { bills, loading, failed, retry, add, edit, remove } = useBills();
  const { accounts, loading: waiting } = useAccounts();
  const { settings } = useMoneySettings();
  const today = useToday();
  const [form, setForm] = useState<{ editing: Bill | null } | null>(null);
  const [paying, setPaying] = useState<Bill | null>(null);
  const [deleting, setDeleting] = useState<Bill | null>(null);

  if (failed) return <ErrorFallback title="Couldn't load your bills" onRetry={retry} />;
  // The forms pick an account as soon as they open.
  if (loading || waiting) return <PageSkeleton />;

  const sorted = [...bills].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const payday = settings && periodEnd(settings.schedule, today);
  const isSoon = (b: Bill) => b.dueDate >= today && payday !== null && b.dueDate < payday;
  const groups = [
    { title: t.late, bills: sorted.filter((b) => b.dueDate < today) },
    { title: t.soon, bills: sorted.filter(isSoon) },
    { title: t.later, bills: sorted.filter((b) => b.dueDate >= today && !isSoon(b)) },
  ].filter((g) => g.bills.length > 0);

  return (
    <div lang="fil" className={s.list}>
      <div className={s.listTop}>
        <h1 className={s.listTitle}>{t.title}</h1>
        <Button onClick={() => setForm({ editing: null })}>{t.add}</Button>
      </div>
      {bills.length === 0 && <p className={s.card}>{t.empty}</p>}
      {groups.map((group) => (
        <section key={group.title} className={s.card}>
          <h2 className={s.h2}>{group.title}</h2>
          <ul className={s.rows}>
            {group.bills.map((bill) => (
              <li key={bill.id}>
                <div className={s.rowText}>
                  <p className={s.rowTitle}>{bill.title}</p>
                  <p className={s.rowMeta} data-late={bill.dueDate < today || undefined}>
                    {copy.due(bill.dueDate, today)} · {formatShortDate(bill.dueDate)}
                  </p>
                </div>
                <p className={s.rowAmount}>{formatPeso(bill.amount)}</p>
                <div className={s.rowActions}>
                  <Button
                    variant="secondary"
                    aria-label={t.payTitle(bill.title)}
                    onClick={() => setPaying(bill)}
                  >
                    {t.paid}
                  </Button>
                  <ActionMenu
                    label={bill.title}
                    onEdit={() => setForm({ editing: bill })}
                    onDelete={() => setDeleting(bill)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {bills.length > 0 && (
        <div>
          <Button
            variant="secondary"
            onClick={() =>
              downloadFile("trackr-bills.ics", billsCalendar(bills), "text/calendar")
            }
          >
            <TbCalendarDown size={18} aria-hidden />
            {t.calendar}
          </Button>
          <p className="mt-3 text-soft">{t.calendarHint}</p>
        </div>
      )}

      {form && (
        <BillModal
          editing={form.editing}
          accounts={accounts}
          onClose={() => setForm(null)}
          onSave={(bill) => (form.editing ? edit(form.editing.id, bill) : add(bill))}
        />
      )}
      {paying && (
        <PayBillModal bill={paying} accounts={accounts} onClose={() => setPaying(null)} />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete bill?"
          description={`"${deleting.title}" will be gone for good. Its past payments stay in your list.`}
          onClose={() => setDeleting(null)}
          onConfirm={() => remove([deleting.id])}
        />
      )}
    </div>
  );
}
