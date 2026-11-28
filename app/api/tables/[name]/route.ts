import { NextResponse } from "next/server";
import { getTableRows, findTable, getTableQuality } from "@/lib/schema";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * GET /api/tables/[name]?schema=public&limit=50&offset=0&sort=col&order=asc&q=text
 * Returns all rows of any table. Add ?quality=1 for a data-quality profile.
 */
export async function GET(
  req: Request,
  { params }: { params: { name: string } }
) {
  const url = new URL(req.url);
  const name = decodeURIComponent(params.name);
  const schema = url.searchParams.get("schema") ?? "public";

  try {
    const table = await findTable(name, schema);
    if (!table) {
      return NextResponse.json(
        { ok: false, error: `Tabla no encontrada: ${schema}.${name}` },
        { status: 404 }
      );
    }

    if (url.searchParams.get("quality") === "1") {
      const { quality } = await getTableQuality(name, schema);
      return NextResponse.json({ ok: true, table, quality });
    }

    const limit = clampInt(Number(url.searchParams.get("limit") ?? "50"), 1, 1000);
    const offset = clampInt(Number(url.searchParams.get("offset") ?? "0"), 0, Number.MAX_SAFE_INTEGER);
    const order = url.searchParams.get("order") === "desc" ? "desc" : "asc";

    const result = await getTableRows(name, {
      schema,
      limit,
      offset,
      sort: url.searchParams.get("sort"),
      order,
      search: url.searchParams.get("q"),
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

function clampInt(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, Math.floor(v)));
}
