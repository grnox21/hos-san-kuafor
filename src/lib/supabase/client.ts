/**
 * Browser-side client — used to talk to Supabase (Postgres + PostgREST +
 * Auth + Storage). Now a same-shaped shim over the PHP/MySQL backend in
 * hostinger-backend/ instead: every `.from(table).select()...`/`.rpc()`/
 * `.auth.*`/`.storage.*` call site elsewhere in this codebase is untouched
 * — only what's behind createClient() changed. Talks to the backend via
 * root-relative paths (`/api/...`, `/uploads/...`), which is why the
 * recommended deployment is the frontend's `out/` and the backend's
 * `hostinger-backend/api` + `hostinger-backend/uploads` merged into the
 * SAME public_html (same origin — no CORS setup needed). See
 * hostinger-backend/README.md if you need them on different origins.
 */

import type { Database } from "@/lib/supabase/types";

type Tables = Database["public"]["Tables"];
type Functions = Database["public"]["Functions"];

export type ApiError = { message: string };
export type ApiResult<T> = { data: T | null; error: ApiError | null; count?: number | null };

type Filter = { col: string; op: string; value: unknown };
type OrderSpec = { col: string; ascending: boolean };

async function postJson<T = unknown>(url: string, body: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
    const json = await res.json();
    return json as ApiResult<T>;
  } catch {
    return { data: null, error: { message: "Ağ hatası. Sunucuya ulaşılamadı." } };
  }
}

/**
 * Parses PostgREST-style `.or("col.op.val,col.op.val")` strings — the two
 * call sites that use `.or()` elsewhere in this codebase were written
 * against that exact syntax and are left as-is; this is what translates it
 * for table.php, which speaks structured JSON instead of that string
 * format.
 */
function parseOrExpr(expr: string): Filter[] {
  return expr.split(",").map((part) => {
    const [col, op, ...rest] = part.split(".");
    const raw = rest.join(".");
    return { col, op, value: op === "is" ? null : raw };
  });
}

/**
 * Two generics: `Row` is always the table's row shape (from `Database`);
 * `Result` is what awaiting the builder actually resolves to — `Row[]` by
 * default, narrowed to `Row` (or `Row | null`) once `.single()` /
 * `.maybeSingle()` is chained. Both are compile-time-only — see the casts
 * in single()/maybeSingle() below; nothing here changes at runtime, this
 * only reproduces the shape supabase-js's own client had.
 */
class QueryBuilder<Row, Result = Row[]> implements PromiseLike<ApiResult<Result>> {
  private action: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private selectCols = "*";
  private filters: Filter[] = [];
  private orGroups: Filter[][] = [];
  private orderSpec?: OrderSpec;
  private limitN?: number;
  private countMode?: "exact";
  private headOnly = false;
  private singleFlag = false;
  private maybeSingleFlag = false;
  private values?: unknown;
  private onConflictCols?: string;

  constructor(private table: string) {}

  select(cols = "*", opts?: { count?: "exact"; head?: boolean }): this {
    this.selectCols = cols;
    if (opts?.count) this.countMode = opts.count;
    if (opts?.head) this.headOnly = true;
    return this;
  }
  eq(col: string, value: unknown): this {
    this.filters.push({ col, op: "eq", value });
    return this;
  }
  neq(col: string, value: unknown): this {
    this.filters.push({ col, op: "neq", value });
    return this;
  }
  gt(col: string, value: unknown): this {
    this.filters.push({ col, op: "gt", value });
    return this;
  }
  gte(col: string, value: unknown): this {
    this.filters.push({ col, op: "gte", value });
    return this;
  }
  lt(col: string, value: unknown): this {
    this.filters.push({ col, op: "lt", value });
    return this;
  }
  lte(col: string, value: unknown): this {
    this.filters.push({ col, op: "lte", value });
    return this;
  }
  is(col: string, value: null): this {
    this.filters.push({ col, op: "is", value });
    return this;
  }
  in(col: string, values: unknown[]): this {
    this.filters.push({ col, op: "in", value: values });
    return this;
  }
  contains(col: string, value: unknown): this {
    this.filters.push({ col, op: "contains", value });
    return this;
  }
  not(col: string, op: string, value: unknown): this {
    if (op === "is" && value === null) this.filters.push({ col, op: "not_is", value: null });
    return this;
  }
  or(expr: string): this {
    this.orGroups.push(parseOrExpr(expr));
    return this;
  }
  order(col: string, opts?: { ascending?: boolean }): this {
    this.orderSpec = { col, ascending: opts?.ascending ?? true };
    return this;
  }
  limit(n: number): this {
    this.limitN = n;
    return this;
  }
  /** Narrows the awaited result to a single row (errors if the match isn't exactly one row — enforced server-side, see table.php). */
  single(): QueryBuilder<Row, Row> {
    this.singleFlag = true;
    return this as unknown as QueryBuilder<Row, Row>;
  }
  /** Narrows the awaited result to one row or null (no error if there isn't a match). */
  maybeSingle(): QueryBuilder<Row, Row | null> {
    this.maybeSingleFlag = true;
    return this as unknown as QueryBuilder<Row, Row | null>;
  }
  insert(values: Partial<Row> | Partial<Row>[]): this {
    this.action = "insert";
    this.values = values;
    return this;
  }
  upsert(values: Partial<Row> | Partial<Row>[], opts?: { onConflict?: string }): this {
    this.action = "upsert";
    this.values = values;
    this.onConflictCols = opts?.onConflict;
    return this;
  }
  update(values: Partial<Row>): this {
    this.action = "update";
    this.values = values;
    return this;
  }
  delete(): this {
    this.action = "delete";
    return this;
  }

  // Thenable, so `await supabase.from(...).select(...)` and `Promise.all([...])` both work unchanged.
  then<TResult1 = ApiResult<Result>, TResult2 = never>(
    onfulfilled?: ((value: ApiResult<Result>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  private execute(): Promise<ApiResult<Result>> {
    const body: Record<string, unknown> = {
      table: this.table,
      action: this.action,
      select: this.selectCols,
      filters: this.filters,
      orGroups: this.orGroups,
    };
    if (this.orderSpec) body.order = this.orderSpec;
    if (this.limitN) body.limit = this.limitN;
    if (this.countMode) body.count = this.countMode;
    if (this.headOnly) body.head = true;
    if (this.singleFlag) body.single = true;
    if (this.maybeSingleFlag) body.maybeSingle = true;
    if (this.values !== undefined) body.values = this.values;
    if (this.onConflictCols) body.onConflict = this.onConflictCols;
    return postJson<Result>("/api/table.php", body);
  }
}

export type SupabaseAdminUser = {
  userId: string;
  email: string | null;
  role: "owner" | "admin" | "staff";
  staffId: string | null;
  staffName: string | null;
};

function bucketApi(bucket: string) {
  return {
    async upload(path: string, file: File, _opts?: { upsert?: boolean }) {
      void _opts; // upsert is implicit here: uploading to the same path overwrites.
      const form = new FormData();
      form.append("bucket", bucket);
      form.append("path", path);
      form.append("file", file);
      try {
        const res = await fetch("/api/upload.php", { method: "POST", credentials: "include", body: form });
        const json = await res.json();
        if (json.error) return { data: null, error: json.error as ApiError };
        return { data: { path: json.data.path as string }, error: null };
      } catch {
        return { data: null, error: { message: "Ağ hatası." } };
      }
    },
    getPublicUrl(path: string) {
      return { data: { publicUrl: `/uploads/${bucket}/${path}` } };
    },
    async remove(paths: string[]) {
      for (const p of paths) {
        await postJson("/api/storage_delete.php", { bucket, path: p });
      }
      return { data: null, error: null };
    },
  };
}

/** Browser-side client — see file header. Safe to use in Client Components. */
export function createClient() {
  return {
    /** Table name is checked against `Database["public"]["Tables"]` (src/lib/supabase/types.ts) so every `.select()`/`.insert()`/etc. call site keeps the same inferred row type it had under supabase-js. */
    from<K extends keyof Tables>(table: K) {
      return new QueryBuilder<Tables[K]["Row"]>(table as string);
    },
    /** Function name + args/return shape are checked against `Database["public"]["Functions"]`, same reasoning as from() above. */
    async rpc<K extends keyof Functions>(fnName: K, args: Functions[K]["Args"] = {} as Functions[K]["Args"]): Promise<ApiResult<Functions[K]["Returns"]>> {
      return postJson(`/api/endpoints/rpc_${String(fnName)}.php`, args);
    },
    auth: {
      async signInWithPassword({ email, password }: { email: string; password: string }) {
        const result = await postJson<SupabaseAdminUser>("/api/endpoints/auth_login.php", { email, password });
        if (result.error) return { data: null, error: result.error };
        return { data: { user: result.data }, error: null };
      },
      async getUser() {
        const result = await postJson<SupabaseAdminUser>("/api/endpoints/auth_me.php", {});
        return { data: { user: result.data }, error: null };
      },
      async signOut() {
        await postJson("/api/endpoints/auth_logout.php", {});
        return { error: null };
      },
    },
    storage: {
      from: bucketApi,
    },
  };
}
