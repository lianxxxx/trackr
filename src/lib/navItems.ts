import { copy } from "@/lib/copy";
import { RxDashboard } from "react-icons/rx";
import { HiOutlineArrowsRightLeft } from "react-icons/hi2";
import { PiWallet } from "react-icons/pi";
import { GoGoal } from "react-icons/go";
import { LuSparkles } from "react-icons/lu";
import { IconType } from "react-icons";

export interface NavItem {
  label: string;
  href: string;
  icon: IconType;
}

export const navItems: NavItem[] = [
  { label: copy.nav.home, href: "/dashboard", icon: RxDashboard },
  {
    label: copy.nav.list,
    href: "/transactions",
    icon: HiOutlineArrowsRightLeft,
  },
  { label: copy.nav.accounts, href: "/account", icon: PiWallet },
  { label: copy.nav.goals, href: "/goals", icon: GoGoal },
  { label: copy.nav.insights, href: "/insights", icon: LuSparkles },
];
