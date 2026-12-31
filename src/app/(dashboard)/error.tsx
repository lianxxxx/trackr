"use client";

import { useEffect } from "react";
import ErrorFallback from "@/components/ui/ErrorFallback";
import { useCopy } from "@/hooks/useCopy";

export default function DashboardError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const copy = useCopy();
  useEffect(() => console.error(error), [error]);
  return (
    <ErrorFallback
      title={copy.ui.pageBroke}
      description={copy.ui.pageBrokeHint}
      onRetry={retry}
    />
  );
}
