// Supabase returns at most 1000 rows per request, so read page by page.
const CHUNK = 1000;

type Page = PromiseLike<{
  data: Record<string, unknown>[] | null;
  error: unknown;
}>;

export async function fetchAll(getPage: (from: number, to: number) => Page) {
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += CHUNK) {
    const { data, error } = await getPage(from, from + CHUNK - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < CHUNK) return rows;
  }
}
