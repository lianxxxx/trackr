import type { IconType } from "react-icons";
import { GoGoal } from "react-icons/go";
import { HiOutlineArrowsRightLeft } from "react-icons/hi2";
import { LuReceipt, LuSettings, LuSparkles } from "react-icons/lu";
import { PiHandCoins, PiWallet } from "react-icons/pi";
import { RxDashboard } from "react-icons/rx";
import { TbDots } from "react-icons/tb";
import type { Copy } from "@/lib/copy/en";

export interface NavItem {
  /** Its words are in copy.nav. */
  name: keyof Copy["nav"];
  href: string;
  icon: IconType;
}

/** The pages in the bar at the bottom of the phone. */
export const mainItems: NavItem[] = [
  { name: "home", href: "/dashboard", icon: RxDashboard },
  { name: "list", href: "/transactions", icon: HiOutlineArrowsRightLeft },
  { name: "accounts", href: "/account", icon: PiWallet },
  { name: "goals", href: "/goals", icon: GoGoal },
];

/** In the sidebar's foot, and at the top on a phone. The demo has no login, so it has none. */
export const settingsPage: NavItem = {
  name: "settings",
  href: "/settings",
  icon: LuSettings,
};

/** On a phone these are one tap further, under "More". */
export const moreItems: NavItem[] = [
  { name: "insights", href: "/insights", icon: LuSparkles },
  { name: "bills", href: "/bills", icon: LuReceipt },
  { name: "utang", href: "/utang", icon: PiHandCoins },
];

export const morePage: NavItem = {
  name: "more",
  href: "/more",
  icon: TbDots,
};
