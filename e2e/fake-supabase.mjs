// A stand-in for Supabase, for the browser tests. It runs the real migrations in
// a Postgres that lives in memory, so the security rules and balances are the
// real ones. It only understands the few requests this app makes.
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { gzipSync } from "node:zlib";
import { newDb } from "../supabase/tests/db.ts";

const PORT = 54321;
const pg = await newDb();
const users = new Map();

const part = (data) => Buffer.from(JSON.stringify(data)).toString("base64url");
function session(user) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = `${part({ alg: "HS256", typ: "JWT" })}.${part({ sub: user.id, exp, role: "authenticated" })}.${part("made-up")}`;
  return { access_token: token, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: user.id, user };
}

const quote = (name) => {
  if (!/^[a-z_0-9]+$/.test(name)) throw new Error(`Bad name: ${name}`);
  return `"${name}"`;
};

/** Turns "?user_id=eq.1&id=in.(2,3)" into SQL. */
function where(params, values) {
  const tests = [];
  for (const [key, raw] of params) {
    if (["select", "order", "offset", "limit", "columns", "on_conflict"].includes(key)) continue;
    const [, op, value] = /^(eq|gte|in)\.(.*)$/s.exec(raw);
    values.push(op === "in" ? value.slice(1, -1).split(",").map((v) => v.replace(/^"|"$/g, "")) : value);
    const sign = { eq: "=", gte: ">=", in: "= any" }[op];
    tests.push(`${quote(key)}${op === "in" ? "::text" : ""} ${sign} ($${values.length})`);
  }
  return tests.length ? ` where ${tests.join(" and ")}` : "";
}

async function rest(req, path, params, body) {
  const claims = /^Bearer [^.]+\.([^.]+)/.exec(req.headers.authorization ?? "");
  const sub = claims && JSON.parse(Buffer.from(claims[1], "base64url")).sub;
  const values = [];
  const queries = [];
  if (path.startsWith("rpc/")) {
    const args = Object.entries(body ?? {});
    queries.push([
      `select ${quote(path.slice(4))}(${args.map(([k], i) => `${quote(k)} => $${i + 1}`)}) as result`,
      args.map(([, v]) => v),
    ]);
  } else if (req.method === "GET") {
    const order = (params.get("order") ?? "").split(",").filter(Boolean).map((o) => {
      const [column, direction] = o.split(".");
      return `${quote(column)} ${direction === "desc" ? "desc" : "asc"}`;
    });
    queries.push([
      `select * from ${quote(path)}${where(params, values)}${order.length ? ` order by ${order}` : ""} limit ${Number(params.get("limit") ?? 1000)} offset ${Number(params.get("offset") ?? 0)}`,
      values,
    ]);
  } else if (req.method === "POST") {
    const prefer = String(req.headers.prefer);
    for (const row of [body].flat()) {
      const keys = Object.keys(row);
      const conflict = prefer.includes("merge-duplicates")
        ? ` on conflict (${path === "money_settings" ? "user_id" : "id"}) do update set ${keys.map((k) => `${quote(k)} = excluded.${quote(k)}`)}`
        : prefer.includes("ignore-duplicates") ? " on conflict do nothing" : "";
      queries.push([
        `insert into ${quote(path)} (${keys.map(quote)}) values (${keys.map((_, i) => `$${i + 1}`)})${conflict}`,
        Object.values(row),
      ]);
    }
  } else if (req.method === "PATCH") {
    const keys = Object.keys(body);
    values.push(...Object.values(body));
    const set = keys.map((k, i) => `${quote(k)} = $${i + 1}`);
    queries.push([`update ${quote(path)} set ${set}${where(params, values)}`, values]);
  } else if (req.method === "DELETE") {
    queries.push([`delete from ${quote(path)}${where(params, values)}`, values]);
  }
  return pg.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [sub ?? ""]);
    await tx.exec(`set local role ${sub ? "authenticated" : "anon"}`);
    let rows = [];
    for (const [sql, args] of queries) {
      // Dates stay plain text, like the real API sends them.
      ({ rows } = await tx.query(sql, args, { parsers: { 1082: (v) => v } }));
    }
    return path.startsWith("rpc/") ? rows[0].result : rows;
  });
}

async function auth(req, path, params, body) {
  const known = [...users.values()];
  if (path === "signup") {
    if (known.some((u) => u.email === body.email)) return [422, { code: "user_already_exists", msg: "exists" }];
    const user = {
      id: randomUUID(), aud: "authenticated", role: "authenticated", email: body.email,
      user_metadata: body.data ?? {}, app_metadata: {}, identities: [], last_sign_in_at: new Date().toISOString(), created_at: new Date().toISOString(),
    };
    users.set(user.id, user);
    await pg.query("insert into auth.users values ($1)", [user.id]);
    return [200, session(user)];
  }
  if (path === "token") {
    const user = known.find((u) => (params.get("grant_type") === "password" ? u.email === body.email : u.id === body.refresh_token));
    if (user && params.get("grant_type") === "password") user.last_sign_in_at = new Date().toISOString();
    return user ? [200, session(user)] : [400, { code: "invalid_credentials", msg: "no" }];
  }
  if (path === "logout") return [204, null];
  const sub = JSON.parse(Buffer.from(req.headers.authorization.split(".")[1], "base64url")).sub;
  return [200, users.get(sub)];
}

createServer(async (req, res) => {
  const send = (status, data) => {
    res.writeHead(status, {
      "content-type": "application/json",
      ...(data !== null && status !== 204 && { "content-encoding": "gzip" }),
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "*",
      "access-control-allow-headers": req.headers["access-control-request-headers"] ?? "*",
    });
    // The real one also sends its answers zipped.
    res.end(data === null || status === 204 ? undefined : gzipSync(JSON.stringify(data)));
  };
  if (req.method === "OPTIONS") return send(200, {});
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const [, api, , ...rest_] = url.pathname.split("/");
  try {
    let text = "";
    for await (const chunk of req) text += chunk;
    const body = text ? JSON.parse(text) : null;
    if (api === "auth") return send(...(await auth(req, rest_.join("/"), url.searchParams, body)));
    if (api === "rest") {
      const data = await rest(req, rest_.join("/"), url.searchParams, body);
      return send(req.method === "GET" || rest_[0] === "rpc" ? 200 : 201, data);
    }
    send(200, {});
  } catch (error) {
    send(error.code === "23505" ? 409 : 400, { code: error.code, message: error.message });
  }
}).listen(PORT, "127.0.0.1", () => console.log("Made-up Supabase is ready."));
