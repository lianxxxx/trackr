"use client";

import { useState } from "react";
import { TbLock, TbTrash, TbUser } from "react-icons/tb";
import * as z from "@/lib/zod";
import { PasswordField, TextField } from "@/components/ui/fields";
import FormModal from "@/components/ui/FormModal";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useForm } from "@/hooks/useForm";
import { useCopy } from "@/hooks/useCopy";
import { words } from "@/lib/copy";
import { changePasswordSchema, LIMITS, nameSchema, say } from "@/lib/schemas";
import { supabase } from "@/lib/supabase";

interface Props {
  onClose: () => void;
}

async function isCurrentPassword(email = "", password: string) {
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error?.code === "invalid_credentials") return false;
  if (error) throw error;
  return true;
}

export function NameModal({ onClose }: Props) {
  const copy = useCopy();
  const t = copy.settings;
  const { user } = useAuth();
  const { showToast } = useToast();
  const { values, errors, busy, update, handleSubmit } = useForm({
    schema: nameSchema,
    initial: { name: String(user.user_metadata?.name ?? "") },
    onSubmit: async ({ name }) => {
      const { error } = await supabase.auth.updateUser({ data: { name } });
      if (error) throw error;
      showToast("success", words().settings.nameSaved);
      onClose();
    },
  });

  return (
    <FormModal
      title={t.editName}
      description={t.editNameIntro}
      submitLabel={copy.ui.saveChanges}
      icon={<TbUser size={18} />}
      busy={busy}
      error={errors.form}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <TextField
        name="name"
        label={copy.auth.name}
        data-autofocus
        autoComplete="name"
        value={values.name}
        error={errors.name}
        maxLength={LIMITS.name}
        onValue={(name) => update({ name })}
      />
    </FormModal>
  );
}

export function PasswordModal({ onClose }: Props) {
  const copy = useCopy();
  const t = copy.settings;
  const { user } = useAuth();
  const { showToast } = useToast();
  const [wrongPassword, setWrongPassword] = useState(false);
  const { values, errors, busy, update, handleSubmit } = useForm({
    schema: changePasswordSchema,
    initial: { currentPassword: "", password: "", confirmPassword: "" },
    onSubmit: async ({ currentPassword, password }) => {
      // Ask for the current password again, so someone who finds the app open
      // can't lock the owner out.
      if (!(await isCurrentPassword(user.email, currentPassword))) {
        setWrongPassword(true);
        return;
      }
      const { error } = await supabase.auth.updateUser({
        password,
        current_password: currentPassword,
      });
      if (error) throw error;
      // Log out every other device.
      await supabase.auth.signOut({ scope: "others" });
      showToast("success", words().auth.changed);
      onClose();
    },
  });

  return (
    <FormModal
      title={t.changePassword}
      description={t.passwordIntro}
      submitLabel={copy.ui.saveChanges}
      icon={<TbLock size={18} />}
      busy={busy}
      error={errors.form}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      {/* Helps password managers save the right login. */}
      <input
        type="text"
        autoComplete="username"
        defaultValue={user.email}
        hidden
      />
      <PasswordField
        name="currentPassword"
        label={t.currentPassword}
        data-autofocus
        autoComplete="current-password"
        value={values.currentPassword}
        error={
          wrongPassword ? t.wrongPassword : errors.currentPassword
        }
        onValue={(currentPassword) => {
          setWrongPassword(false);
          update({ currentPassword });
        }}
      />
      <PasswordField
        name="password"
        label={copy.auth.newPassword}
        autoComplete="new-password"
        value={values.password}
        error={errors.password}
        hint={copy.auth.atLeast}
        onValue={(password) => update({ password })}
      />
      <PasswordField
        name="confirmPassword"
        label={copy.auth.repeatNew}
        autoComplete="new-password"
        value={values.confirmPassword}
        error={errors.confirmPassword}
        onValue={(confirmPassword) => update({ confirmPassword })}
      />
    </FormModal>
  );
}

const deleteSchema = z.object({
  password: z.string().min(1, say((t) => t.yourPassword)),
});

export function DeleteAccountModal({ onClose }: Props) {
  const t = useCopy().settings;
  const { user, logout } = useAuth();
  const [wrongPassword, setWrongPassword] = useState(false);
  const { values, errors, busy, update, handleSubmit } = useForm({
    schema: deleteSchema,
    initial: { password: "" },
    onSubmit: async ({ password }) => {
      if (!(await isCurrentPassword(user.email, password))) {
        setWrongPassword(true);
        return;
      }
      const { error } = await supabase.rpc("delete_my_account");
      if (error) throw error;
      await logout();
    },
  });

  return (
    <FormModal
      title={t.deleteTitle}
      description={t.deleteIntro}
      submitLabel={t.deleteAll}
      icon={<TbTrash size={18} />}
      danger
      busy={busy}
      error={errors.form}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <p className="text-sm text-soft">
        {t.deleteWhat}
      </p>
      <PasswordField
        name="password"
        label={t.yourPassword}
        data-autofocus
        autoComplete="current-password"
        value={values.password}
        error={wrongPassword ? t.wrongPassword : errors.password}
        onValue={(password) => {
          setWrongPassword(false);
          update({ password });
        }}
      />
    </FormModal>
  );
}
