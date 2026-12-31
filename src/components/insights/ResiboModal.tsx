"use client";

import { useEffect, useRef, useState } from "react";
import { TbReceipt } from "react-icons/tb";
import { drawReceipt } from "@/components/insights/drawReceipt";
import Button from "@/components/ui/Button";
import { CheckField } from "@/components/ui/fields";
import Modal from "@/components/ui/Modal";
import { useHome } from "@/hooks/useHome";
import { useCopy } from "@/hooks/useCopy";
import type { Copy } from "@/lib/copy/en";
import { downloadBlob } from "@/lib/csv";
import { resibo, type Receipt } from "@/lib/resibo";
import type { Transaction } from "@/lib/types";

/** What the picture says, for people who can't see it. */
const inWords = (r: Receipt, t: Copy["resibo"]) =>
  [
    `${t.title}, ${r.period}`,
    ...r.items.map((i) => `${i.name}, ${i.detail}: ${i.amount}`),
    `${t.total}: ${r.total}`,
    ...r.facts,
    ...r.thanks,
  ].join(". ");

/** The month as a store receipt, to save or share as a picture. */
export default function ResiboModal({
  transactions,
  month,
  today,
  onClose,
}: {
  transactions: Transaction[];
  month: string;
  today: string;
  onClose: () => void;
}) {
  const t = useCopy().resibo;
  const { home } = useHome();
  // Off every time it opens, so nobody shares their amounts by accident.
  const [amounts, setAmounts] = useState(false);
  const [problem, setProblem] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const jokes = !home || home.setup !== undefined || home.tone !== "out";
  const receipt = resibo(transactions, month, today, { amounts, jokes });
  const words = receipt ? inWords(receipt, t) : "";

  useEffect(() => {
    if (canvas.current && receipt) void drawReceipt(canvas.current, receipt);
    // `words` holds everything on the receipt, so it is drawn again only on a change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words]);

  const picture = async () => {
    // Draw it once more: the switch may have been tapped a moment ago.
    await drawReceipt(canvas.current!, receipt!);
    const blob = await new Promise<Blob | null>((done) => canvas.current!.toBlob(done, "image/png"));
    if (!blob) throw new Error("No picture");
    return new File([blob], `trackr-resibo-${month}.png`, { type: "image/png" });
  };
  const save = () =>
    picture()
      .then((file) => downloadBlob(file.name, file))
      .catch(() => setProblem(t.failed));
  const share = () =>
    picture()
      .then((file) => navigator.share({ files: [file] }))
      // Closing the share menu counts as an error, and there is nothing to fix.
      .catch((error) => error?.name !== "AbortError" && setProblem(t.failed));

  const canShare =
    "canShare" in navigator &&
    navigator.canShare({ files: [new File([""], "a.png", { type: "image/png" })] });

  return (
    <Modal title={t.title} description={t.intro} icon={<TbReceipt size={20} />} fullOnPhone onClose={onClose}>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 pt-2 pb-1">
        <CheckField label={t.show} hint={t.showHint} checked={amounts} onValue={setAmounts} />
        <canvas
          ref={canvas}
          role="img"
          aria-label={words}
          className="mx-auto h-auto w-full max-w-88 rounded-2xl"
        />
        {problem && (
          <p role="alert" className="font-medium text-bad">
            {problem}
          </p>
        )}
      </div>
      <div className="flex shrink-0 gap-2 px-6 pt-4 pb-6">
        <Button variant={canShare ? "secondary" : "primary"} className="flex-1" onClick={save}>
          {t.save}
        </Button>
        {canShare && (
          <Button className="flex-1" onClick={share}>
            {t.share}
          </Button>
        )}
      </div>
    </Modal>
  );
}
