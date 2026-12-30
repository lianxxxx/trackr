"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { buttonClass } from "@/components/ui/Button";
import MessagePage from "@/components/ui/MessagePage";

export default function NotFound() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Every page carries this one along, so load the client only when shown.
    import("@/lib/supabase")
      .then(({ supabase }) => supabase.auth.getSession())
      .then(({ data: { session } }) => {
        setUser(session?.user ?? null);
        setLoading(false);
      });
  }, []);

  const { label, href } = loading
    ? { label: "Go back", href: "/" }
    : user
      ? { label: "Back to dashboard", href: "/dashboard" }
      : { label: "Back to home", href: "/" };

  return (
    <MessagePage title="Page not found" body="This page doesn't exist or has moved.">
      <Link href={href} className={buttonClass("primary")}>
        {label}
      </Link>
    </MessagePage>
  );
}
