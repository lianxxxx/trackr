"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AuthCard from "@/components/auth/AuthCard";
import Button from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/fields";
import FormError from "@/components/ui/FormError";
import TrackrLoader from "@/components/ui/TrackrLoader";
import { useToast } from "@/context/ToastContext";
import { useForm } from "@/hooks/useForm";
import { useCopy } from "@/hooks/useCopy";
import { words } from "@/lib/copy";
import { resetPasswordSchema } from "@/lib/schemas";
import { openedFromResetLink, supabase } from "@/lib/supabase";

/**
 * Opened from the reset email. The link signs the person in first. Being logged
 * in already is not enough: that would skip the current password check.
 */
export default function ResetPasswordForm() {
  const copy = useCopy();
  const t = copy.auth;
  const router = useRouter();
  const { showToast } = useToast();
  const [status, setStatus] = useState<"checking" | "ready" | "expired">(
    "checking",
  );

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setStatus(session && openedFromResetLink ? "ready" : "expired"),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  const { values, errors, busy, update, handleSubmit } = useForm({
    schema: resetPasswordSchema,
    initial: { password: "", confirmPassword: "" },
    onSubmit: async ({ password }) => {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      await supabase.auth.signOut({ scope: "others" });
      showToast("success", words().auth.changed);
      router.replace("/dashboard");
    },
  });

  if (status === "checking") return <TrackrLoader />;
  if (status === "expired") {
    return (
      <AuthCard
        title={t.expired}
        description={t.expiredIntro}
        footer={{ link: t.newLink, href: "/forgot-password" }}
      />
    );
  }

  return (
    <AuthCard title={t.setNew}>
      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
      >
        <PasswordField
          name="password"
          label={t.newPassword}
          autoComplete="new-password"
          value={values.password}
          error={errors.password}
          hint={t.atLeast}
          onValue={(password) => update({ password })}
        />
        <PasswordField
          name="confirmPassword"
          label={t.repeatNew}
          autoComplete="new-password"
          value={values.confirmPassword}
          error={errors.confirmPassword}
          onValue={(confirmPassword) => update({ confirmPassword })}
        />
        <FormError message={errors.form} />
        <Button type="submit" className="w-full py-3" disabled={busy}>
          {busy ? copy.form.saving : t.savePassword}
        </Button>
      </form>
    </AuthCard>
  );
}
