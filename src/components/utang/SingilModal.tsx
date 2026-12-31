"use client";

import { useState } from "react";
import { TbMessageCircle } from "react-icons/tb";
import Button from "@/components/ui/Button";
import { ChoiceField, TextAreaField } from "@/components/ui/fields";
import Modal from "@/components/ui/Modal";
import { useCopy } from "@/hooks/useCopy";
import type { OpenLoan } from "@/lib/loans";
import { singilMessage, type SingilTone } from "@/lib/singil";

/** Writes the message. The user is the one who sends it. */
export default function SingilModal({ loan, onClose }: { loan: OpenLoan; onClose: () => void }) {
  const t = useCopy().utang;
  const [tone, setTone] = useState<SingilTone>("mahinhin");
  const [message, setMessage] = useState(() => singilMessage(loan, "mahinhin"));
  const [said, setSaid] = useState("");

  return (
    <Modal
      title={`${t.singil}: ${loan.person}`}
      description={t.singilIntro}
      icon={<TbMessageCircle size={20} />}
      fullOnPhone
      onClose={onClose}
    >
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-6 pt-2 pb-1">
        <ChoiceField
          name="tone"
          label={t.mood}
          options={t.tones}
          value={tone}
          onValue={(next) => {
            setTone(next);
            setMessage(singilMessage(loan, next));
            setSaid("");
          }}
        />
        <TextAreaField
          name="message"
          label={t.message}
          rows={6}
          value={message}
          onValue={(text) => {
            setMessage(text);
            setSaid("");
          }}
        />
        <p role="status" className="min-h-6 font-medium">
          {said}
        </p>
      </div>
      <div className="flex shrink-0 gap-2 px-6 pt-2 pb-6">
        <Button
          variant="secondary"
          className="flex-1"
          onClick={() =>
            navigator.clipboard.writeText(message).then(
              () => setSaid(t.copied),
              () => setSaid(t.copyFailed),
            )
          }
        >
          {t.copy}
        </Button>
        {/* Phones have a share menu. Many laptops don't. */}
        {"share" in navigator && (
          <Button
            className="flex-1"
            // Closing the share menu counts as an error, and there is nothing to fix.
            onClick={() => navigator.share({ text: message }).catch(() => {})}
          >
            {t.share}
          </Button>
        )}
      </div>
    </Modal>
  );
}
