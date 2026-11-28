import { NextResponse } from "next/server";
import { getCars, type CarFilters } from "@/lib/cars";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function num(sp: URLSearchParams, key: string): number | null {
  const v = sp.get(key);
  if (v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** GET /api/cars?make=&model=&year=&price_min=&price_max=&limit=&offset=&sort=&order= */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const order = sp.get("order") === "desc" ? "desc" : "asc";

  const filters: CarFilters = {
    make: sp.get("make"),
    model: sp.get("model"),
    bodyType: sp.get("body_type"),
    fuelType: sp.get("fuel_type"),
    transmission: sp.get("transmission"),
    location: sp.get("location"),
    year: num(sp, "year"),
    yearMin: num(sp, "year_min"),
    yearMax: num(sp, "year_max"),
    priceMin: num(sp, "price_min"),
    priceMax: num(sp, "price_max"),
    mileageMax: num(sp, "mileage_max"),
    search: sp.get("search"),
    sort: sp.get("sort"),
    order,
    limit: num(sp, "limit") ?? 50,
    offset: num(sp, "offset") ?? 0,
  };

  try {
    const { rows, total } = await getCars(filters);
    return NextResponse.json({ ok: true, total, count: rows.length, rows });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
