import { NextResponse } from "next/server";
import { db, isDbConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const configured = isDbConfigured();
  if (!configured) {
    return NextResponse.json(
      { ok: false, dbConfigured: false, dbConnected: false },
      { status: 503 }
    );
  }
  try {
    const rows = await db().query("SELECT 1::int AS ok", []);
    return NextResponse.json({
      ok: true,
      dbConfigured: true,
      dbConnected: Array.isArray(rows) && rows.length > 0,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        dbConfigured: true,
        dbConnected: false,
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 503 }
    );
  }
}
