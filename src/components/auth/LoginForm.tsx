"use client";

import Link from "next/link";
import AuthCard from "@/components/auth/AuthCard";
import Button from "@/components/ui/Button";
import { PasswordField, TextField } from "@/components/ui/fields";
import FormError from "@/components/ui/FormError";
import { useForm } from "@/hooks/useForm";
import { useGuestOnly } from "@/hooks/useGuestOnly";
import { loginSchema } from "@/lib/schemas";
import { focusRing } from "@/lib/styles";
import { supabase } from "@/lib/supabase";

export default function LoginForm() {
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
      title="Welcome back"
      footer={{ text: "No account yet?", link: "Sign up", href: "/register" }}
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
        <PasswordField
          name="password"
          label="Password"
          autoComplete="current-password"
          value={values.password}
          error={errors.password}
          onValue={(password) => update({ password })}
        />
        <Link
          href="/forgot-password"
          className={`self-end text-sm text-blue-500 hover:text-blue-600 rounded ${focusRing}`}
        >
          Forgot password?
        </Link>
        <FormError message={errors.form} />
        <Button type="submit" className="w-full py-3" disabled={busy}>
          {busy ? "Logging in..." : "Log in"}
        </Button>
      </form>
    </AuthCard>
  );
}
