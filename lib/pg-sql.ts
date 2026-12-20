import "server-only";
import { Pool } from "pg";

// A tiny tagged-template layer over node-postgres with the same surface the
// CMS used with Neon: sql`...`, sql.unsafe(identifier), sql.transaction([...]).
// Works with any Postgres, including Supabase's connection pooler.

class Raw {
  constructor(readonly text: string) {}
}

type Built = { text: string; values: unknown[] };

export interface Query extends PromiseLike<any[]> {
  readonly built: Built;
}

let pool: Pool | null = null;
function getPool(): Pool {
  pool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 3,
  });
  return pool;
}

function build(strings: TemplateStringsArray, params: unknown[]): Built {
  let text = strings[0];
  const values: unknown[] = [];
  params.forEach((p, i) => {
    if (p instanceof Raw) text += p.text;
    else {
      values.push(p);
      text += `$${values.length}`;
    }
    text += strings[i + 1];
  });
  return { text, values };
}

function query(strings: TemplateStringsArray, params: unknown[]): Query {
  const built = build(strings, params);
  return {
    built,
    then(onfulfilled, onrejected) {
      return getPool().query(built.text, built.values).then((r) => r.rows).then(onfulfilled, onrejected);
    },
  };
}

export function createSql() {
  const sql = (strings: TemplateStringsArray, ...params: unknown[]) => query(strings, params);
  sql.unsafe = (text: string) => new Raw(text);
  sql.transaction = async (queries: Query[]) => {
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      const results = [];
      for (const q of queries) results.push((await client.query(q.built.text, q.built.values)).rows);
      await client.query("COMMIT");
      return results;
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  };
  return sql;
}
