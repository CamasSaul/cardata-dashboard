import { NextResponse } from "next/server";
import { listTables } from "@/lib/schema";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** List all tables in the database with columns + row counts. */
export async function GET() {
  try {
    const tables = await listTables();
    return NextResponse.json({ ok: true, count: tables.length, tables });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
