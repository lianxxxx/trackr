"use client";

import Link from "next/link";
import { useState } from "react";
import AuthCard from "@/components/auth/AuthCard";
import Button from "@/components/ui/Button";
import { PasswordField, TextField } from "@/components/ui/fields";
import FormError from "@/components/ui/FormError";
import { useForm } from "@/hooks/useForm";
import { useGuestOnly } from "@/hooks/useGuestOnly";
import { LIMITS, registerSchema } from "@/lib/schemas";
import { muted } from "@/lib/styles";
import { supabase } from "@/lib/supabase";

export default function RegisterForm() {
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
        title="Check your email"
        description={`Open the link we sent to ${sentTo} to finish signing up.`}
        footer={{ link: "Back to login", href: "/login" }}
      />
    );
  }

  return (
    <AuthCard
      title="Create your account"
      footer={{ text: "Already have one?", link: "Log in", href: "/login" }}
    >
      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
      >
        <TextField
          name="name"
          label="Name"
          autoComplete="name"
          value={values.name}
          error={errors.name}
          maxLength={LIMITS.name}
          onValue={(name) => update({ name })}
        />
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
          autoComplete="new-password"
          value={values.password}
          error={errors.password}
          hint="At least 8 characters"
          onValue={(password) => update({ password })}
        />
        <PasswordField
          name="confirmPassword"
          label="Repeat password"
          autoComplete="new-password"
          value={values.confirmPassword}
          error={errors.confirmPassword}
          onValue={(confirmPassword) => update({ confirmPassword })}
        />
        <FormError message={errors.form} />
        <Button type="submit" className="w-full py-3" disabled={busy}>
          {busy ? "Creating account..." : "Create account"}
        </Button>
        <p className={`text-xs text-center ${muted}`}>
          See what we keep on the{" "}
          <Link href="/privacy" className="underline underline-offset-2">
            privacy page
          </Link>
          .
        </p>
      </form>
    </AuthCard>
  );
}
