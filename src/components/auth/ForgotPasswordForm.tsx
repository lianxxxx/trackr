"use client";

import { useState } from "react";
import AuthCard from "@/components/auth/AuthCard";
import Button from "@/components/ui/Button";
import { TextField } from "@/components/ui/fields";
import FormError from "@/components/ui/FormError";
import { useForm } from "@/hooks/useForm";
import { useCopy } from "@/hooks/useCopy";
import { forgotPasswordSchema } from "@/lib/schemas";
import { supabase } from "@/lib/supabase";

export default function ForgotPasswordForm() {
  const t = useCopy().auth;
  const [sent, setSent] = useState(false);
  const { values, errors, busy, update, handleSubmit } = useForm({
    schema: forgotPasswordSchema,
    initial: { email: "" },
    onSubmit: async ({ email }) => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setSent(true);
    },
  });

  const footer = { link: t.back, href: "/login" };

  if (sent) {
    // Same message either way: don't point out which emails have an account.
    return (
      <AuthCard
        title={t.check}
        description={t.onItsWay}
        footer={footer}
      />
    );
  }

  return (
    <AuthCard
      title={t.forgot}
      description={t.forgotIntro}
      footer={footer}
    >
      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
      >
        <TextField
          name="email"
          label={t.email}
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={values.email}
          error={errors.email}
          onValue={(email) => update({ email })}
        />
        <FormError message={errors.form} />
        <Button type="submit" className="w-full py-3" disabled={busy}>
          {busy ? t.sending : t.send}
        </Button>
      </form>
    </AuthCard>
  );
}
