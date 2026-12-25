import type { Metadata } from "next";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to Trackr to manage your accounts, log transactions, and track your goals.",
  alternates: { canonical: "/login" },
};

export default function Page() {
  return <LoginForm />;
}
