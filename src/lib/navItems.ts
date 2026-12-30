import type { IconType } from "react-icons";
import { GoGoal } from "react-icons/go";
import { HiOutlineArrowsRightLeft } from "react-icons/hi2";
import { LuReceipt, LuSettings, LuSparkles } from "react-icons/lu";
import { PiHandCoins, PiWallet } from "react-icons/pi";
import { RxDashboard } from "react-icons/rx";
import { TbDots } from "react-icons/tb";
import { copy } from "@/lib/copy";

export interface NavItem {
  label: string;
  href: string;
  icon: IconType;
}

/** The pages in the bar at the bottom of the phone. */
export const mainItems: NavItem[] = [
  { label: copy.nav.home, href: "/dashboard", icon: RxDashboard },
  { label: copy.nav.list, href: "/transactions", icon: HiOutlineArrowsRightLeft },
  { label: copy.nav.bills, href: "/bills", icon: LuReceipt },
  { label: copy.nav.utang, href: "/utang", icon: PiHandCoins },
];

/** In the sidebar's foot, and at the top on a phone. The demo has no login, so it has none. */
export const settingsPage: NavItem = {
  label: copy.nav.settings,
  href: "/settings",
  icon: LuSettings,
};

/** On a phone these are one tap further, under "Iba pa". */
export const moreItems: NavItem[] = [
  { label: copy.nav.accounts, href: "/account", icon: PiWallet },
  { label: copy.nav.goals, href: "/goals", icon: GoGoal },
  { label: copy.nav.insights, href: "/insights", icon: LuSparkles },
];

export const morePage: NavItem = {
  label: copy.nav.more,
  href: "/more",
  icon: TbDots,
};
