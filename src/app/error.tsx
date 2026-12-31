"use client";

import Link from "next/link";
import Button, { buttonClass } from "@/components/ui/Button";
import MessagePage from "@/components/ui/MessagePage";
import { useCopy } from "@/hooks/useCopy";

export default function Error({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const copy = useCopy();
  return (
    <MessagePage
      title={copy.ui.wrong}
      body={copy.ui.wrongHint}
    >
      <Button onClick={() => retry()}>{copy.ui.again}</Button>
      <Link href="/" className={buttonClass("secondary")}>
        {copy.ui.backHome}
      </Link>
    </MessagePage>
  );
}
