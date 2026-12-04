import { createClient } from "@supabase/supabase-js";
import { toSnakeCaseObj, toCamelCaseObj, camelToSnake } from "./caseMap";

// createClient() itself throws if given undefined (it calls .replace() on the
// URL unconditionally), which would crash the whole build/boot at import time
// whenever these env vars aren't set yet — fall back to placeholders so that
// only actual requests fail (gracefully, as {data: null, error}), not startup.
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
  console.error("SUPABASE_URL / SUPABASE_ANON_KEY are not set — all database reads/writes will fail.");
}

const client = createClient(
  process.env.SUPABASE_URL || "https://unconfigured.supabase.co",
  process.env.SUPABASE_ANON_KEY || "unconfigured",
  // This app has its own JWT-based admin/team-member auth (lib/auth.js) and
  // never uses Supabase Auth, so disable the client's session machinery —
  // it has nothing to persist to and no browser storage to persist it in
  // when this runs server-side.
  { auth: { persistSession: false, autoRefreshToken: false } }
);

// The real @supabase/supabase-js client works in snake_case (it's a thin
// REST client over Postgres). This wrapper lets the rest of the app keep using camelCase
// field names — same shape the code had under Prisma — by translating column
// names going in and row keys coming back out.
class CamelQueryBuilder {
  constructor(qb) {
    this._qb = qb;
  }

  // Supabase's builder returns a new, more-specific object at each step
  // (.select() on a query builder returns a filter builder, etc.) rather
  // than mutating the one it was called on, so every step here must keep
  // that returned object, not just call through to the one we already had.

  select(columns = "*") {
    this._qb = this._qb.select(columns);
    return this;
  }

  insert(data) {
    this._qb = this._qb.insert(toSnakeCaseObj(data));
    return this;
  }

  update(data) {
    this._qb = this._qb.update(toSnakeCaseObj(data));
    return this;
  }

  delete() {
    this._qb = this._qb.delete();
    return this;
  }

  eq(col, val) {
    this._qb = this._qb.eq(camelToSnake(col), val);
    return this;
  }

  neq(col, val) {
    this._qb = this._qb.neq(camelToSnake(col), val);
    return this;
  }

  in(col, vals) {
    this._qb = this._qb.in(camelToSnake(col), vals);
    return this;
  }

  ilike(col, pattern) {
    this._qb = this._qb.ilike(camelToSnake(col), pattern);
    return this;
  }

  order(col, options) {
    this._qb = this._qb.order(camelToSnake(col), options);
    return this;
  }

  limit(n) {
    this._qb = this._qb.limit(n);
    return this;
  }

  async single() {
    const { data, error } = await this._qb.single();
    return { data: toCamelCaseObj(data), error };
  }

  async maybeSingle() {
    const { data, error } = await this._qb.maybeSingle();
    return { data: toCamelCaseObj(data), error };
  }

  then(onFulfilled, onRejected) {
    return this._qb.then(({ data, error }) => ({ data: toCamelCaseObj(data), error })).then(onFulfilled, onRejected);
  }
}

export function db(table) {
  return new CamelQueryBuilder(client.from(camelToSnake(table)));
}

// No native upsert in the SDK — match on a unique column, then insert or update.
export async function upsertOne(table, matchColumn, matchValue, data) {
  const { data: existing } = await db(table).select("id").eq(matchColumn, matchValue).maybeSingle();
  if (existing) {
    return db(table).update(data).eq(matchColumn, matchValue).select().single();
  }
  return db(table)
    .insert({ ...data, [matchColumn]: matchValue })
    .select()
    .single();
}

export const supabase = client;
