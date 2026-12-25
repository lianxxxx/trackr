"use client";

import { MdAdd } from "react-icons/md";
import { TbPencil } from "react-icons/tb";
import Button from "@/components/ui/Button";
import FormError from "@/components/ui/FormError";
import Modal from "@/components/ui/Modal";

interface Props {
  title: string;
  description: string;
  submitLabel: string;
  editing?: boolean;
  icon?: React.ReactNode;
  danger?: boolean;
  busy: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  children: React.ReactNode;
}

export default function FormModal({
  title,
  description,
  submitLabel,
  editing = false,
  icon = editing ? <TbPencil size={18} /> : <MdAdd size={20} />,
  danger = false,
  busy,
  error,
  onClose,
  onSubmit,
  children,
}: Props) {
  return (
    <Modal
      title={title}
      description={description}
      icon={icon}
      tone={danger ? "red" : "blue"}
      fullOnPhone
      busy={busy}
      onClose={onClose}
    >
      <form
        noValidate
        onSubmit={onSubmit}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-6 pt-2 pb-1">
          {children}
          <FormError message={error} />
        </div>
        <div className="flex gap-2 px-6 pt-4 pb-6 shrink-0">
          <Button
            variant="secondary"
            className="flex-1"
            disabled={busy}
            onClick={onClose}
          >
            Discard
          </Button>
          <Button
            type="submit"
            variant={danger ? "danger" : "primary"}
            className="flex-1"
            disabled={busy}
          >
            {busy ? "Saving..." : submitLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
