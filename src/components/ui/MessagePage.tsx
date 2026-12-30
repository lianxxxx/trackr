import TrackrMark from "@/components/TrackrMark";

/** A whole page with one short message, for errors and wrong links. */
export default function MessagePage({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-ground px-6 text-center text-ink">
      <TrackrMark className="h-12 w-auto text-blue-400" />
      <div>
        <h1 className="font-serif text-4xl tracking-tight wrap-anywhere sm:text-5xl">{title}</h1>
        <p className="mt-3 max-w-sm text-soft">{body}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">{children}</div>
    </main>
  );
}
