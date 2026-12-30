"use client";

import { useEffect, useState } from "react";
import { TbLogout } from "react-icons/tb";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useAuth } from "@/context/AuthContext";
import { useStore } from "@/context/StoreContext";

export default function LogoutDialog({ onClose }: { onClose: () => void }) {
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
      title="Log out?"
      description={
        n === 0
          ? "You'll go back to the login page. Your money data is cleared from this device."
          : `${n === 1 ? "1 entry has" : `${n} entries have`} not been sent yet. Logging out now deletes ${n === 1 ? "it" : "them"} for good.`
      }
      confirmLabel="Log out"
      icon={<TbLogout size={18} />}
      onClose={onClose}
      onConfirm={logout}
    />
  );
}
