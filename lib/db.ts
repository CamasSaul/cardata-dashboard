import { neon } from "@neondatabase/serverless";

/**
 * Conexión a Neon (PostgreSQL serverless).
 *
 * Se acepta una cadena de conexión completa en DATABASE_URL (recomendado;
 * la que da Neon, con ?sslmode=require), POSTGRES_URL o NEON_DATABASE_URL.
 * Si no está, se construye desde las variables NEON_HOST / NEON_PORT /
 * NEON_DB / NEON_USER / NEON_PASSWORD (mismos nombres que usa el proyecto
 * CardataScraper).
 */
export function getDatabaseUrl(): string | null {
  const direct =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.NEON_DATABASE_URL;
  if (direct && direct.trim()) return direct.trim();

  const host = process.env.NEON_HOST?.trim();
  const db = process.env.NEON_DB?.trim();
  const user = process.env.NEON_USER?.trim();
  const password = process.env.NEON_PASSWORD?.trim();
  const port = process.env.NEON_PORT?.trim() || "5432";

  if (host && db && user && password) {
    return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(
      password
    )}@${host}:${port}/${encodeURIComponent(db)}?sslmode=require`;
  }
  return null;
}

export function isDbConfigured(): boolean {
  return Boolean(getDatabaseUrl());
}

let cached: ReturnType<typeof neon> | null = null;

export function db(): ReturnType<typeof neon> {
  if (cached) return cached;
  const url = getDatabaseUrl();
  if (!url) {
    throw new Error(
      "Base de datos no configurada. Define DATABASE_URL o las variables NEON_HOST, NEON_PORT, NEON_DB, NEON_USER y NEON_PASSWORD."
    );
  }
  cached = neon(url);
  return cached;
}

export type Row = Record<string, unknown>;

export async function query<T extends Row = Row>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const sql = db();
  const rows = await sql.query(text, params);
  return rows as T[];
}

/** Quote a SQL identifier safely (" -> ""). */
export function quoteIdent(ident: string): string {
  return '"' + ident.replace(/"/g, '""') + '"';
}
