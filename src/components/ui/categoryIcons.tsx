import type { ReactElement } from "react";
import { RiMoneyDollarCircleLine } from "react-icons/ri";
import {
  TbBolt,
  TbBook,
  TbBuildingBank,
  TbCar,
  TbCash,
  TbCreditCard,
  TbDeviceLaptop,
  TbDeviceTv,
  TbHeartbeat,
  TbPlaneTilt,
  TbShieldCheck,
  TbShoppingBag,
  TbTag,
  TbTargetArrow,
  TbToolsKitchen2,
} from "react-icons/tb";
import type { AccountType } from "@/lib/types";

const transactionIcons: Record<string, ReactElement> = {
  Food: <TbToolsKitchen2 size={16} />,
  Transport: <TbCar size={16} />,
  Shopping: <TbShoppingBag size={16} />,
  Bills: <TbBolt size={16} />,
  Health: <TbHeartbeat size={16} />,
  Entertainment: <TbDeviceTv size={16} />,
  Salary: <TbCash size={16} />,
  Freelance: <TbCash size={16} />,
  Investment: <TbCash size={16} />,
};

const goalIcons: Record<string, ReactElement> = {
  travel: <TbPlaneTilt size={20} />,
  emergency: <TbShieldCheck size={20} />,
  gadget: <TbDeviceLaptop size={20} />,
  education: <TbBook size={20} />,
};

export const accountIcons: Record<AccountType, ReactElement> = {
  bank: <TbBuildingBank size={22} />,
  ewallet: <RiMoneyDollarCircleLine size={22} />,
  cash: <TbCash size={22} />,
  credit: <TbCreditCard size={22} />,
};

// Custom categories fall back to a plain icon.
export const transactionIcon = (category: string) =>
  transactionIcons[category] ?? <TbTag size={16} />;

export const goalIcon = (category: string) =>
  goalIcons[category] ?? <TbTargetArrow size={20} />;
