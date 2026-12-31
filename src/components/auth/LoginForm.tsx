"use client";

import Link from "next/link";
import AuthCard from "@/components/auth/AuthCard";
import Button from "@/components/ui/Button";
import { PasswordField, TextField } from "@/components/ui/fields";
import FormError from "@/components/ui/FormError";
import { useForm } from "@/hooks/useForm";
import { useGuestOnly } from "@/hooks/useGuestOnly";
import { useCopy } from "@/hooks/useCopy";
import { loginSchema } from "@/lib/schemas";
import { focusRing } from "@/lib/styles";
import { supabase } from "@/lib/supabase";

export default function LoginForm() {
  const t = useCopy().auth;
  useGuestOnly();
  const { values, errors, busy, update, handleSubmit } = useForm({
    schema: loginSchema,
    initial: { email: "", password: "" },
    // useGuestOnly opens the dashboard once the login goes through.
    onSubmit: async (data) => {
      const { error } = await supabase.auth.signInWithPassword(data);
      if (error) throw error;
    },
  });

  return (
    <AuthCard
      title={t.welcome}
      footer={{ text: t.noAccount, link: t.signUp, href: "/register" }}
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
        <PasswordField
          name="password"
          label={t.password}
          autoComplete="current-password"
          value={values.password}
          error={errors.password}
          onValue={(password) => update({ password })}
        />
        <Link
          href="/forgot-password"
          className={`self-end py-1 text-sm text-link hover:underline rounded ${focusRing}`}
        >
          {t.forgot}
        </Link>
        <FormError message={errors.form} />
        <Button type="submit" className="w-full py-3" disabled={busy}>
          {busy ? t.loggingIn : t.logIn}
        </Button>
      </form>
    </AuthCard>
  );
}
