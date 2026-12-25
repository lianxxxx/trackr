"use client";

import { useEffect } from "react";
import ErrorFallback from "@/components/ui/ErrorFallback";

export default function DashboardError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => console.error(error), [error]);
  return (
    <ErrorFallback
      title="This page didn't load"
      description="Something broke on our side. Try again in a moment."
      onRetry={retry}
    />
  );
}
