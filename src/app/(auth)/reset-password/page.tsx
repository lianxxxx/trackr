import type { Metadata } from "next";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Set a new password",
  description:
    "Choose a new password for your Trackr account.",
  robots: { index: false },
  alternates: { canonical: null },
};

export default function Page() {
  return <ResetPasswordForm />;
}
