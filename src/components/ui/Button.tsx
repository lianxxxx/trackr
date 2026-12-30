import { focusRing } from "@/lib/styles";

const variants = {
  primary: "bg-brand hover:bg-brand-hover text-white",
  secondary: "bg-face text-ink border border-rule hover:bg-well",
  danger: "bg-(--red) hover:bg-red-700 text-white",
};

/** Also for links that should look like a button. */
export const buttonClass = (variant: keyof typeof variants, more = "") =>
  `inline-flex items-center justify-center gap-2 rounded-full ${more.includes("min-h-") ? "" : "min-h-11"} ${more.includes("px-") ? "" : "px-5"} py-2 ${more.includes("text-base") ? "" : "text-sm"} font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${focusRing} ${variants[variant]} ${more}`;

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
      className={buttonClass(variant, className)}
      {...props}
    />
  );
}
