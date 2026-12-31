"use client";

import Link from "next/link";
import { useState } from "react";
import AuthCard from "@/components/auth/AuthCard";
import Button from "@/components/ui/Button";
import { PasswordField, TextField } from "@/components/ui/fields";
import FormError from "@/components/ui/FormError";
import { useForm } from "@/hooks/useForm";
import { useGuestOnly } from "@/hooks/useGuestOnly";
import { useCopy } from "@/hooks/useCopy";
import { LIMITS, registerSchema } from "@/lib/schemas";
import { muted } from "@/lib/styles";
import { supabase } from "@/lib/supabase";

export default function RegisterForm() {
  const t = useCopy().auth;
  useGuestOnly();
  const [sentTo, setSentTo] = useState("");
  const { values, errors, busy, update, handleSubmit } = useForm({
    schema: registerSchema,
    initial: { name: "", email: "", password: "", confirmPassword: "" },
    onSubmit: async ({ name, email, password }) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name },
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      });
      if (error) throw error;
      // No session means Supabase wants the email confirmed first.
      if (!data.session) setSentTo(email);
    },
  });

  if (sentTo) {
    return (
      <AuthCard
        title={t.check}
        description={t.openLink(sentTo)}
        footer={{ link: t.back, href: "/login" }}
      />
    );
  }

  return (
    <AuthCard
      title={t.create}
      footer={{ text: t.haveOne, link: t.logIn, href: "/login" }}
    >
      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
      >
        <TextField
          name="name"
          label={t.name}
          autoComplete="name"
          value={values.name}
          error={errors.name}
          maxLength={LIMITS.name}
          onValue={(name) => update({ name })}
        />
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
        <PasswordField
          name="password"
          label={t.password}
          autoComplete="new-password"
          value={values.password}
          error={errors.password}
          hint={t.atLeast}
          onValue={(password) => update({ password })}
        />
        <PasswordField
          name="confirmPassword"
          label={t.repeat}
          autoComplete="new-password"
          value={values.confirmPassword}
          error={errors.confirmPassword}
          onValue={(confirmPassword) => update({ confirmPassword })}
        />
        <FormError message={errors.form} />
        <Button type="submit" className="w-full py-3" disabled={busy}>
          {busy ? t.creating : t.submitCreate}
        </Button>
        <p className={`text-xs text-center ${muted}`}>
          {t.privacyBefore}{" "}
          <Link href="/privacy" className="underline underline-offset-2">
            {t.privacyLink}
          </Link>
          .
        </p>
      </form>
    </AuthCard>
  );
}
