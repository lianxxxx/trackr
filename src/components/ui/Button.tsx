import { focusRing } from "@/lib/styles";

const variants = {
  primary: "bg-brand hover:brightness-110 text-white shadow-key",
  secondary: "bg-face text-ink shadow-key-plain hover:brightness-97 dark:hover:brightness-115",
  danger: "bg-(--red) hover:brightness-110 text-white shadow-key-red",
};

/** Also for links that should look like a button. */
export const buttonClass = (variant: keyof typeof variants, more = "") =>
  `inline-flex items-center justify-center gap-2 rounded-full ${more.includes("min-h-") ? "" : "min-h-11"} ${more.includes("px-") ? "" : "px-5"} py-2 ${more.includes("text-base") ? "" : "text-sm"} font-semibold transition-[transform,box-shadow,filter] duration-75 active:translate-y-1 active:shadow-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${focusRing} ${variants[variant]} ${more}`;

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
