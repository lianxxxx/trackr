import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";

const folder = path.resolve(import.meta.dirname, "..");
export const readSql = (file: string) =>
  readFileSync(path.join(folder, file), "utf8");

const files = readdirSync(path.join(folder, "migrations")).sort();
export const OLD = files.filter((f) => f < "20261230");
export const NEW = files.filter((f) => f >= "20261230");

export const ANA = "00000000-0000-4000-8000-00000000000a";
export const BEN = "00000000-0000-4000-8000-00000000000b";

// The parts of Supabase the migrations rely on, open defaults included.
const SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public
    grant all on tables to anon, authenticated;
  alter default privileges in schema public
    grant all on functions to anon, authenticated;
  insert into auth.users values ('${ANA}'), ('${BEN}');
`;

/** A Postgres that lives in memory. It never talks to a real database. */
export async function newDb(migrations: string[] = [...OLD, ...NEW]) {
  const pg = await PGlite.create();
  await pg.exec(SUPABASE);
  for (const file of migrations) await pg.exec(readSql(`migrations/${file}`));
  return pg;
}

export type Db = PGlite;
type Row = Record<string, unknown>;

/** Runs a query the way the app does: signed in as one user, rules on. */
export async function as<T = Row>(
  pg: Db,
  user: string | null,
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  return pg.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [
      user ?? "",
    ]);
    await tx.exec(`set local role ${user ? "authenticated" : "anon"}`);
    return (await tx.query<T>(sql, params)).rows;
  });
}

/** Adds one row and gives back its id. */
export async function add(pg: Db, user: string, table: string, row: Row) {
  const all = { ...row, user_id: row.user_id ?? user };
  const keys = Object.keys(all);
  const [{ id }] = await as<{ id: string }>(
    pg,
    user,
    `insert into public.${table} (${keys.join(", ")})
     values (${keys.map((_, i) => `$${i + 1}`).join(", ")}) returning id`,
    Object.values(all),
  );
  return id;
}

export async function balance(pg: Db, id: string) {
  const { rows } = await pg.query<{ balance: string }>(
    "select balance from public.accounts where id = $1",
    [id],
  );
  return Number(rows[0].balance);
}
