"use client";

import Link from "next/link";
import { TbChevronRight, TbLanguage } from "react-icons/tb";
import s from "@/components/home/money.module.css";
import LanguageSwitch from "@/components/ui/LanguageSwitch";
import { useAppHref } from "@/context/StoreContext";
import { useCopy } from "@/hooks/useCopy";
import { moreItems } from "@/lib/navItems";

/** The rest of the pages, for phones. Laptops have them in the sidebar. */
export default function MoreView() {
  const copy = useCopy();
  const to = useAppHref();
  return (
    <div className={s.list}>
      <h1 className={s.listTitle}>{copy.nav.more}</h1>
      <ul className={`${s.card} divide-y divide-rule`}>
        {moreItems.map(({ name, href, icon: Icon }) => (
          <li key={href}>
            <Link href={to(href)} className="flex min-h-16 items-center gap-4 text-lg font-medium">
              <Icon size={22} className="text-soft" aria-hidden />
              {copy.nav[name]}
              <TbChevronRight size={20} className="ml-auto text-soft" aria-hidden />
            </Link>
          </li>
        ))}
        <li className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 py-2 text-lg font-medium">
          <TbLanguage size={22} className="text-soft" aria-hidden />
          <span className="mr-auto">{copy.ui.language}</span>
          <LanguageSwitch />
        </li>
      </ul>
    </div>
  );
}
