"use client";

import { useEffect, useState } from "react";
import { TbLogout } from "react-icons/tb";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useAuth } from "@/context/AuthContext";
import { useStore } from "@/context/StoreContext";
import { useCopy } from "@/hooks/useCopy";

export default function LogoutDialog({ onClose }: { onClose: () => void }) {
  const t = useCopy().logout;
  const { logout } = useAuth();
  const { outbox } = useStore();
  // Asked from the device, because another tab can have unsent entries too.
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    void outbox.all().then((items) => setN(items.length));
  }, [outbox]);
  if (n === null) return null;
  return (
    <ConfirmDialog
      title={t.title}
      description={
        n === 0
          ? t.intro
          : t.unsent(n)
      }
      confirmLabel={t.button}
      icon={<TbLogout size={18} />}
      onClose={onClose}
      onConfirm={logout}
    />
  );
}
