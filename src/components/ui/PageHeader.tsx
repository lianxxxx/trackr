import { muted } from "@/lib/styles";

export default function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 mb-6">
      <div className="min-w-0">
        <h1 className="font-serif text-3xl sm:text-4xl tracking-tight wrap-break-word">
          {title}
        </h1>
        <p className={`text-sm mt-1 ${muted}`}>{description}</p>
      </div>
      {children && (
        <div className="flex shrink-0 items-center gap-2">{children}</div>
      )}
    </div>
  );
}
