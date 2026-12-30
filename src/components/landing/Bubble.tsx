/** The tilted note that points at something. */
export default function Bubble({
  tail = "left-6",
  className = "",
  children,
}: {
  tail?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`z-10 inline-flex rounded-full bg-brand px-4 py-1.5 text-sm font-semibold text-white shadow-key ${className}`}
    >
      {children}
      <span
        aria-hidden
        className={`absolute -bottom-2 h-3 w-3 rotate-45 rounded-[2px] bg-(--blue-edge) ${tail} -z-10`}
      />
    </span>
  );
}
