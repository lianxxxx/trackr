const tones = {
  blue: "bg-well shadow-dent text-link",
  red: "bg-well shadow-dent text-bad",
};

export default function IconTile({
  children,
  tone = "blue",
}: {
  children: React.ReactNode;
  tone?: keyof typeof tones;
}) {
  return (
    <span
      aria-hidden
      className={`shrink-0 flex items-center justify-center ${tones[tone]} w-9 h-9 rounded-xl`}
    >
      {children}
    </span>
  );
}
