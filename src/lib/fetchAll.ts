// Supabase returns at most 1000 rows per request, so read page by page.
const CHUNK = 1000;
const TOGETHER = 4;

type Page = PromiseLike<{
  data: Record<string, unknown>[] | null;
  error: unknown;
}>;

export async function fetchAll(getPage: (from: number, to: number) => Page) {
  const read = async (index: number) => {
    const { data, error } = await getPage(index * CHUNK, (index + 1) * CHUNK - 1);
    // Asked past the end, which happens when the last page is exactly full.
    if ((error as { code?: string } | null)?.code === "PGRST103") return [];
    if (error) throw error;
    return data ?? [];
  };
  const rows = await read(0);
  // Most people fit in one page. For the rest, ask for the next ones together.
  for (let next = 1; rows.length === next * CHUNK; next += TOGETHER) {
    const pages = await Promise.all(
      Array.from({ length: TOGETHER }, (_, i) => read(next + i)),
    );
    rows.push(...pages.flat());
  }
  // An entry added on another phone while reading moves the pages by one, and the
  // last row of a page comes again.
  return [...new Map(rows.map((row) => [row.id, row])).values()];
}
