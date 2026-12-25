import { VscEmptyWindow } from "react-icons/vsc";
import { muted } from "@/lib/styles";

export default function EmptyState({
  title,
  description,
  icon = <VscEmptyWindow size={32} />,
  children,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <span aria-hidden className="text-slate-300 dark:text-slate-600">
        {icon}
      </span>
      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
        {title}
      </p>
      {description && <p className={`text-xs ${muted}`}>{description}</p>}
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}
