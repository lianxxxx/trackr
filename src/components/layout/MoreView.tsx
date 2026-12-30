"use client";

import Link from "next/link";
import { TbChevronRight } from "react-icons/tb";
import s from "@/components/home/money.module.css";
import { useAppHref } from "@/context/StoreContext";
import { copy } from "@/lib/copy";
import { useMoreItems } from "@/hooks/useMoreItems";

/** The rest of the pages, for phones. Laptops have them in the sidebar. */
export default function MoreView() {
  const to = useAppHref();
  const items = useMoreItems();
  return (
    <div lang="fil" className={s.list}>
      <h1 className={s.listTitle}>{copy.nav.more}</h1>
      <ul className={`${s.card} divide-y divide-rule`}>
        {items.map(({ label, href, icon: Icon }) => (
          <li key={href}>
            <Link href={to(href)} className="flex min-h-16 items-center gap-4 text-lg font-medium">
              <Icon size={22} className="text-soft" aria-hidden />
              {label}
              <TbChevronRight size={20} className="ml-auto text-soft" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
