"use client";

import { useState } from "react";
import { TbTrash } from "react-icons/tb";
import s from "@/components/home/money.module.css";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import ErrorFallback from "@/components/ui/ErrorFallback";
import { useTransfers } from "@/hooks/useTransfers";
import { copy } from "@/lib/copy";
import { formatDate } from "@/lib/dates";
import { formatPeso } from "@/lib/money";
import { focusRing } from "@/lib/styles";
import type { Account, Transfer } from "@/lib/types";

const t = copy.lipat;
const PAGE_SIZE = 10;

/** Past transfers, newest first. A wrong one is deleted and added again. */
export default function TransferList({ accounts }: { accounts: Account[] }) {
  const { transfers, failed, retry, remove } = useTransfers();
  const [wanted, setWanted] = useState(PAGE_SIZE);
  const [deleting, setDeleting] = useState<Transfer | null>(null);
  if (failed) return <ErrorFallback title="Couldn't load your transfers" onRetry={retry} />;
  if (transfers.length === 0) return null;

  const name = (id: string | null) =>
    accounts.find((a) => a.id === id)?.name ?? t.gone;
  const line = (x: Transfer) => t.line(name(x.fromAccount), name(x.toAccount));

  return (
    <section lang="fil" className={`${s.card} mt-6`}>
      <h2 className={s.h2}>{t.history}</h2>
      <ul className={s.rows}>
        {transfers.slice(0, wanted).map((x) => (
          <li key={x.id}>
            <div className={s.rowText}>
              <p className={s.rowTitle}>{line(x)}</p>
              <p className={s.rowMeta}>
                {[formatDate(x.date), x.fee > 0 && t.withFee(x.fee), x.note]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <p className={s.rowAmount}>{formatPeso(x.amount)}</p>
            <button
              type="button"
              aria-label={`Delete: ${line(x)}, ${formatPeso(x.amount)}`}
              onClick={() => setDeleting(x)}
              className={`cursor-pointer rounded-full p-2.5 text-soft hover:text-bad ${focusRing}`}
            >
              <TbTrash size={18} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {transfers.length > wanted && (
        <button
          type="button"
          className={s.link}
          onClick={() => setWanted(wanted + PAGE_SIZE)}
        >
          {copy.list.more}
        </button>
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete transfer?"
          description="The money goes back to where it was, and the fee is taken off your list."
          onClose={() => setDeleting(null)}
          onConfirm={() => remove([deleting.id])}
        />
      )}
    </section>
  );
}
