import "server-only";

// A tiny tagged-template layer over Cloudflare D1's REST API, with the surface
// the CMS uses: sql`...`, sql.unsafe(identifier), sql.transaction([...]).
// The site runs on Vercel, so it reaches D1 over HTTPS rather than a binding.

class Raw {
  constructor(readonly text: string) {}
}

export type Built = { text: string; values: unknown[] };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;
/** Runs statements in order, as one batch, and returns each one's rows. */
export type Executor = (statements: Built[]) => Promise<Row[][]>;

export interface Query extends PromiseLike<Row[]> {
  readonly built: Built;
}

// Pasted values often carry spaces, quotes or a "Bearer " prefix: drop them.
function envValue(name: string): string {
  return (process.env[name] ?? "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/^Bearer\s+/i, "")
    .trim();
}

export function d1Configured(): boolean {
  return Boolean(
    envValue("CLOUDFLARE_ACCOUNT_ID") &&
      envValue("CLOUDFLARE_D1_DATABASE_ID") &&
      envValue("CLOUDFLARE_API_TOKEN"),
  );
}

type D1Response = {
  success: boolean;
  errors?: { code?: number; message: string }[];
  result?: { results?: Row[]; success?: boolean }[];
};

const d1Executor: Executor = async (statements) => {
  const url =
    `https://api.cloudflare.com/client/v4/accounts/${envValue("CLOUDFLARE_ACCOUNT_ID")}` +
    `/d1/database/${envValue("CLOUDFLARE_D1_DATABASE_ID")}/query`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${envValue("CLOUDFLARE_API_TOKEN")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      batch: statements.map((s) => ({ sql: s.text, params: s.values })),
    }),
    cache: "no-store",
  });
  const body = (await res.json().catch(() => null)) as D1Response | null;
  if (!res.ok || !body?.success) {
    const detail = body?.errors?.map((e) => e.message).join("; ") || `HTTP ${res.status}`;
    throw new Error(`Cloudflare D1 query failed: ${detail}`);
  }
  return (body.result ?? []).map((r) => r.results ?? []);
};

function bindable(value: unknown): unknown {
  if (value === undefined) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  return value;
}

function build(strings: TemplateStringsArray, params: unknown[]): Built {
  let text = strings[0];
  const values: unknown[] = [];
  params.forEach((p, i) => {
    if (p instanceof Raw) text += p.text;
    else {
      values.push(bindable(p));
      text += `?${values.length}`;
    }
    text += strings[i + 1];
  });
  return { text, values };
}

export function createSql(exec: Executor = d1Executor) {
  const sql = (strings: TemplateStringsArray, ...params: unknown[]): Query => {
    const built = build(strings, params);
    return {
      built,
      then(onfulfilled, onrejected) {
        return exec([built]).then(([rows]) => rows ?? []).then(onfulfilled, onrejected);
      },
    };
  };
  sql.unsafe = (text: string) => new Raw(text);
  /** D1 runs a batch as one transaction: all statements apply, or none do. */
  sql.transaction = (queries: Query[]) => exec(queries.map((q) => q.built));
  return sql;
}

export type Sql = ReturnType<typeof createSql>;
