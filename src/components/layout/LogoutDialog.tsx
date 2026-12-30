"use client";

import { TbLogout } from "react-icons/tb";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useAuth } from "@/context/AuthContext";
import { useEntry } from "@/context/EntryContext";

export default function LogoutDialog({ onClose }: { onClose: () => void }) {
  const { logout } = useAuth();
  const { waiting } = useEntry();
  const n = waiting.length;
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
