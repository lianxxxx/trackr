import { focusRing } from "@/lib/styles";

const variants = {
  primary: "bg-blue-500 hover:bg-blue-600 text-white",
  secondary:
    "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800",
  danger: "bg-red-500 hover:bg-red-600 text-white",
};

interface Props extends React.ComponentProps<"button"> {
  variant?: keyof typeof variants;
}

export default function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: Props) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${focusRing} ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
