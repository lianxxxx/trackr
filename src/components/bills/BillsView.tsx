"use client";

import { useState } from "react";
import { TbCalendarDown, TbPlus } from "react-icons/tb";
import BillModal from "@/components/bills/BillModal";
import PayBillModal from "@/components/bills/PayBillModal";
import s from "@/components/home/money.module.css";
import ActionMenu from "@/components/ui/ActionMenu";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import ErrorFallback from "@/components/ui/ErrorFallback";
import PageHeader from "@/components/ui/PageHeader";
import PageSkeleton from "@/components/ui/PageSkeleton";
import { useAccounts } from "@/hooks/useAccounts";
import { useBills, type BillInput } from "@/hooks/useBills";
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
  const { accounts, loading: waiting, failed: noAccounts, retry: again } = useAccounts();
  const { settings, loading: reading } = useMoneySettings();
  const today = useToday();
  const [form, setForm] = useState<{ editing: Bill | null } | null>(null);
  const [paying, setPaying] = useState<Bill | null>(null);
  const [deleting, setDeleting] = useState<Bill | null>(null);

  if (failed || noAccounts) {
    return (
      <ErrorFallback
        title="Couldn't load your bills"
        onRetry={() => {
          retry();
          again();
        }}
      />
    );
  }
  // The forms pick an account as soon as they open.
  if (loading || waiting || reading) return <PageSkeleton />;

  const sorted = [...bills].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const payday = settings && periodEnd(settings.schedule, today);
  const until = settings?.schedule.kind === "until" ? settings.schedule.date : null;
  const isSoon = (b: Bill) => b.dueDate >= today && payday !== null && b.dueDate < payday;
  const groups = [
    { title: t.late, bills: sorted.filter((b) => b.dueDate < today) },
    { title: until ? copy.route.until(until) : t.soon, bills: sorted.filter(isSoon) },
    { title: !payday ? t.next : until ? t.after : t.later, bills: sorted.filter((b) => b.dueDate >= today && !isSoon(b)) },
  ].filter((g) => g.bills.length > 0);

  return (
    <div className={s.list}>
      <PageHeader title={t.title} description={t.subtitle}>
        <Button onClick={() => setForm({ editing: null })}>
          <TbPlus size={18} aria-hidden />
          {t.add}
        </Button>
      </PageHeader>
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
          onSave={(bill, attempt) =>
            form.editing
              ? edit(form.editing.id, bill)
              : // A new bill always comes with its date.
                add(bill as BillInput, attempt)
          }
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
