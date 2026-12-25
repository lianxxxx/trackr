"use client";

import { useState } from "react";
import AuthCard from "@/components/auth/AuthCard";
import Button from "@/components/ui/Button";
import { TextField } from "@/components/ui/fields";
import FormError from "@/components/ui/FormError";
import { useForm } from "@/hooks/useForm";
import { forgotPasswordSchema } from "@/lib/schemas";
import { supabase } from "@/lib/supabase";

const footer = { link: "Back to login", href: "/login" };

export default function ForgotPasswordForm() {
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

  if (sent) {
    // Same message either way: don't point out which emails have an account.
    return (
      <AuthCard
        title="Check your email"
        description="If that email has an account, a reset link is on its way."
        footer={footer}
      />
    );
  }

  return (
    <AuthCard
      title="Forgot password?"
      description="Enter your email and we'll send a reset link."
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
          label="Email"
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
          {busy ? "Sending..." : "Send reset link"}
        </Button>
      </form>
    </AuthCard>
  );
}
