const tones = {
  blue: "bg-blue-50 dark:bg-blue-500/10 text-blue-500",
  red: "bg-red-50 dark:bg-red-500/10 text-red-500",
};

const sizes = {
  sm: "w-8 h-8 rounded-lg",
  md: "w-9 h-9 rounded-xl",
  lg: "w-11 h-11 rounded-xl",
};

export default function IconTile({
  children,
  tone = "blue",
  size = "md",
}: {
  children: React.ReactNode;
  tone?: keyof typeof tones;
  size?: keyof typeof sizes;
}) {
  return (
    <span
      aria-hidden
      className={`shrink-0 flex items-center justify-center ${tones[tone]} ${sizes[size]}`}
    >
      {children}
    </span>
  );
}
