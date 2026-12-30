import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";

/** The two ways in. */
export default function Cta({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <Link href="/register" className={buttonClass("primary", "min-h-13 px-7 text-base")}>
        Start tracking
      </Link>
      <Link href="/demo" className={buttonClass("secondary", "min-h-13 px-7 text-base")}>
        Try the demo
      </Link>
    </div>
  );
}
