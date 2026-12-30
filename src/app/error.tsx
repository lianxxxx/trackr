"use client";

import Link from "next/link";
import Button, { buttonClass } from "@/components/ui/Button";
import MessagePage from "@/components/ui/MessagePage";

export default function Error({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <MessagePage
      title="Something went wrong"
      body="This page didn't load. Try again, or head back home."
    >
      <Button onClick={() => retry()}>Try again</Button>
      <Link href="/" className={buttonClass("secondary")}>
        Back to home
      </Link>
    </MessagePage>
  );
}
