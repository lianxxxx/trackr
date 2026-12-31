"use client";

import { useState } from "react";
import { TbTrash } from "react-icons/tb";
import Button from "@/components/ui/Button";
import FormError from "@/components/ui/FormError";
import Modal from "@/components/ui/Modal";
import { useCopy } from "@/hooks/useCopy";
import { friendlyError } from "@/lib/errors";
import { muted } from "@/lib/styles";

interface Props {
  title: string;
  description: string;
  confirmLabel?: string;
  icon?: React.ReactNode;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

/** Asks before something that can't be undone. Closes only once it worked. */
export default function ConfirmDialog({
  title,
  description,
  confirmLabel,
  icon = <TbTrash size={18} />,
  onClose,
  onConfirm,
}: Props) {
  const copy = useCopy();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(friendlyError(err));
      setBusy(false);
    }
  };

  return (
    <Modal
      title={title}
      icon={icon}
      tone="red"
      closeOnBackdrop
      busy={busy}
      onClose={onClose}
    >
      <div className="flex flex-col gap-4 px-6 pb-6">
        <p className={`text-sm wrap-anywhere ${muted}`}>{description}</p>
        <FormError message={error} />
        <div className="flex gap-2">
          <Button
            data-autofocus
            variant="secondary"
            className="flex-1"
            disabled={busy}
            onClick={onClose}
          >
            {copy.form.cancel}
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            disabled={busy}
            onClick={confirm}
          >
            {busy ? copy.ui.wait : (confirmLabel ?? copy.ui.delete)}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
