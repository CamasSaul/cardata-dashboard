import { query, quoteIdent } from "./db";

export type ColumnInfo = {
  name: string;
  dataType: string;
  nullable: boolean;
  default: string | null;
  ordinal: number;
};

export type TableInfo = {
  schema: string;
  name: string;
  rowCount: number;
  columns: ColumnInfo[];
};

const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_$]*$/;

function fqn(schema: string, table: string): string {
  return `${quoteIdent(schema)}.${quoteIdent(table)}`;
}

/** List all user tables in the database with their columns and row counts. */
export async function listTables(): Promise<TableInfo[]> {
  const tables = await query<{
    table_schema: string;
    table_name: string;
  }>(
    `SELECT table_schema, table_name
     FROM information_schema.tables
     WHERE table_schema NOT IN ('pg_catalog','information_schema')
       AND table_type = 'BASE TABLE'
     ORDER BY table_schema, table_name`
  );

  return Promise.all(
    tables.map(async (t) => {
      const [cols, count] = await Promise.all([
        query<{
          column_name: string;
          data_type: string;
          is_nullable: string;
          column_default: string | null;
          ordinal_position: number;
        }>(
          `SELECT column_name, data_type, is_nullable, column_default, ordinal_position
           FROM information_schema.columns
           WHERE table_schema = $1 AND table_name = $2
           ORDER BY ordinal_position`,
          [t.table_schema, t.table_name]
        ),
        query<{ count: number }>(
          `SELECT COUNT(*)::int AS count FROM ${fqn(t.table_schema, t.table_name)}`
        ),
      ]);

      return {
        schema: t.table_schema,
        name: t.table_name,
        rowCount: count[0]?.count ?? 0,
        columns: cols.map((c) => ({
          name: c.column_name,
          dataType: c.data_type,
          nullable: c.is_nullable === "YES",
          default: c.column_default,
          ordinal: c.ordinal_position,
        })),
      } satisfies TableInfo;
    })
  );
}

/**
 * Find a table by name (and optional schema). Only returns tables that
 * actually exist, which whitelists identifiers before interpolation.
 */
export async function findTable(
  name: string,
  schema = "public"
): Promise<TableInfo | null> {
  if (!IDENT_RE.test(name) || !IDENT_RE.test(schema)) return null;
  const tables = await listTables();
  return (
    tables.find((t) => t.name === name && t.schema === schema) ??
    tables.find((t) => t.name === name) ??
    null
  );
}

export type TableRowsOptions = {
  schema?: string;
  limit?: number;
  offset?: number;
  sort?: string | null;
  order?: "asc" | "desc";
  search?: string | null;
};

export type TableRowsResult = {
  table: TableInfo;
  rows: Record<string, unknown>[];
  total: number;
  limit: number;
  offset: number;
};

/** Fetch rows from any table, with pagination, optional sort and search. */
export async function getTableRows(
  name: string,
  opts: TableRowsOptions = {}
): Promise<TableRowsResult> {
  const schema = opts.schema ?? "public";
  const table = await findTable(name, schema);
  if (!table) throw new Error(`Tabla no encontrada: ${schema}.${name}`);

  const limit = clampInt(opts.limit ?? 50, 1, 500);
  const offset = clampInt(opts.offset ?? 0, 0, Number.MAX_SAFE_INTEGER);

  const ident = fqn(table.schema, table.name);
  const params: unknown[] = [];

  // Optional free-text search across all columns (cast to text).
  let where = "";
  const search = opts.search?.trim();
  if (search) {
    params.push(`%${search}%`);
    const idx = params.length;
    const ors = table.columns
      .map((c) => `${quoteIdent(c.name)}::text ILIKE $${idx}`)
      .join(" OR ");
    where = `WHERE (${ors})`;
  }

  // Optional sort, whitelisted against real columns.
  let orderBy = "";
  if (opts.sort && table.columns.some((c) => c.name === opts.sort)) {
    const dir = opts.order === "desc" ? "DESC" : "ASC";
    orderBy = `ORDER BY ${quoteIdent(opts.sort)} ${dir} NULLS LAST`;
  }

  const totalRows = await query<{ count: number }>(
    `SELECT COUNT(*)::int AS count FROM ${ident} ${where}`,
    params
  );
  const total = totalRows[0]?.count ?? 0;

  const rows = await query(
    `SELECT * FROM ${ident} ${where} ${orderBy} LIMIT ${limit} OFFSET ${offset}`,
    params
  );

  return { table, rows, total, limit, offset };
}

function clampInt(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, Math.floor(v)));
}

export type ColumnQuality = {
  column: string;
  dataType: string;
  total: number;
  nonNull: number;
  nulls: number;
  nullPct: number;
  distinct: number;
};

/** Per-column data-quality profile for any table. */
export async function getTableQuality(
  name: string,
  schema = "public"
): Promise<{ table: TableInfo; quality: ColumnQuality[] }> {
  const table = await findTable(name, schema);
  if (!table) throw new Error(`Tabla no encontrada: ${schema}.${name}`);
  if (table.columns.length === 0) return { table, quality: [] };

  const ident = fqn(table.schema, table.name);
  const selects = table.columns
    .map((c) => {
      const q = quoteIdent(c.name);
      return `COUNT(${q})::int AS nn_${sanitizeAlias(c.name)},
              COUNT(DISTINCT ${q})::int AS d_${sanitizeAlias(c.name)}`;
    })
    .join(",\n");

  const rows = await query<Record<string, number>>(
    `SELECT COUNT(*)::int AS total, ${selects} FROM ${ident}`
  );
  const r = rows[0] ?? { total: 0 };
  const total = r.total ?? 0;

  const quality: ColumnQuality[] = table.columns.map((c) => {
    const key = sanitizeAlias(c.name);
    const nonNull = r[`nn_${key}`] ?? 0;
    const nulls = total - nonNull;
    return {
      column: c.name,
      dataType: c.dataType,
      total,
      nonNull,
      nulls,
      nullPct: total > 0 ? (nulls / total) * 100 : 0,
      distinct: r[`d_${key}`] ?? 0,
    };
  });

  return { table, quality };
}

function sanitizeAlias(s: string): string {
  return s.replace(/[^A-Za-z0-9_]/g, "_");
}
