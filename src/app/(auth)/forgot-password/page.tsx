import type { Metadata } from "next";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot password",
  description:
    "Get a link to reset your Trackr password.",
  robots: { index: false },
  alternates: { canonical: null },
};

export default function Page() {
  return <ForgotPasswordForm />;
}
