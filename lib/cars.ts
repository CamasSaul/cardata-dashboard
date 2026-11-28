import { query } from "./db";
import { mexicanStatesCovered, type MexicanState } from "./mexico";

/** KPIs generales de la tabla `cars` (autos normalizados en Neon). */
export type CarKpis = {
  total: number;
  con_precio: number;
  con_kilometraje: number;
  con_anio: number;
  con_combustible: number;
  con_transmision: number;
  con_marca: number;
  marcas: number;
  modelos: number;
  precio_min: number | null;
  precio_max: number | null;
  precio_promedio: number | null;
  precio_mediana: number | null;
  km_promedio: number | null;
  anio_min: number | null;
  anio_max: number | null;
  ultima_actualizacion: string | null;
  nuevos_24h: number;
};

export async function getCarKpis(): Promise<CarKpis> {
  const rows = await query<CarKpis & Record<string, unknown>>(
    `SELECT
       COUNT(*)::int AS total,
       COUNT(*) FILTER (WHERE price IS NOT NULL)::int AS con_precio,
       COUNT(*) FILTER (WHERE mileage IS NOT NULL)::int AS con_kilometraje,
       COUNT(*) FILTER (WHERE year IS NOT NULL)::int AS con_anio,
       COUNT(*) FILTER (WHERE fuel_type IS NOT NULL)::int AS con_combustible,
       COUNT(*) FILTER (WHERE transmission IS NOT NULL)::int AS con_transmision,
       COUNT(*) FILTER (WHERE make IS NOT NULL)::int AS con_marca,
       COUNT(DISTINCT make)::int AS marcas,
       COUNT(DISTINCT model)::int AS modelos,
       MIN(price)::float8 AS precio_min,
       MAX(price)::float8 AS precio_max,
       AVG(price)::float8 AS precio_promedio,
       (PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY price))::float8 AS precio_mediana,
       AVG(mileage)::float8 AS km_promedio,
       MIN(year)::int AS anio_min,
       MAX(year)::int AS anio_max,
       MAX(created_at)::text AS ultima_actualizacion,
       COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours')::int AS nuevos_24h
     FROM cars`
  );
  const r = rows[0];
  return {
    total: Number(r?.total ?? 0),
    con_precio: Number(r?.con_precio ?? 0),
    con_kilometraje: Number(r?.con_kilometraje ?? 0),
    con_anio: Number(r?.con_anio ?? 0),
    con_combustible: Number(r?.con_combustible ?? 0),
    con_transmision: Number(r?.con_transmision ?? 0),
    con_marca: Number(r?.con_marca ?? 0),
    marcas: Number(r?.marcas ?? 0),
    modelos: Number(r?.modelos ?? 0),
    precio_min: numOrNull(r?.precio_min),
    precio_max: numOrNull(r?.precio_max),
    precio_promedio: numOrNull(r?.precio_promedio),
    precio_mediana: numOrNull(r?.precio_mediana),
    km_promedio: numOrNull(r?.km_promedio),
    anio_min: numOrNull(r?.anio_min),
    anio_max: numOrNull(r?.anio_max),
    ultima_actualizacion: (r?.ultima_actualizacion as string | null) ?? null,
    nuevos_24h: Number(r?.nuevos_24h ?? 0),
  };
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export type CategoryCount = { name: string; value: number };

/**
 * Distinct Mexican states represented in `cars.location`.
 * `location` is a messy scraped slug; states are inferred (see lib/mexico.ts).
 */
export async function getMexicanStatesCovered(): Promise<MexicanState[]> {
  const rows = await query<{ location: string }>(
    `SELECT DISTINCT location FROM cars WHERE location IS NOT NULL AND TRIM(location) <> ''`
  );
  return mexicanStatesCovered(rows.map((r) => r.location));
}

/** Top makes by number of listings. */
export async function getTopMakes(limit = 10): Promise<CategoryCount[]> {
  const rows = await query<{ name: string; value: number }>(
    `SELECT COALESCE(NULLIF(TRIM(make), ''), '(sin dato)') AS name,
            COUNT(*)::int AS value
     FROM cars
     GROUP BY 1
     ORDER BY value DESC, name ASC
     LIMIT $1`,
    [limit]
  );
  return rows.map((r) => ({ name: r.name, value: Number(r.value) }));
}

/** Median price per make (only listings with price), top by volume. */
export async function getPriceByMake(limit = 10): Promise<CategoryCount[]> {
  const rows = await query<{ name: string; value: number }>(
    `WITH counts AS (
       SELECT make, COUNT(*)::int AS n
       FROM cars
       WHERE make IS NOT NULL AND price IS NOT NULL
       GROUP BY make
       ORDER BY n DESC
       LIMIT $1
     )
     SELECT c.make AS name,
            (PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY c.price))::float8 AS value
     FROM cars c
     JOIN counts ON counts.make = c.make
     WHERE c.price IS NOT NULL
     GROUP BY c.make
     ORDER BY value DESC`,
    [limit]
  );
  return rows.map((r) => ({ name: r.name, value: Number(r.value) }));
}

/** Listings per model year. */
export async function getListingsByYear(): Promise<
  { anio: number; total: number; con_precio: number }[]
> {
  const rows = await query<{ anio: number; total: number; con_precio: number }>(
    `SELECT year::int AS anio,
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE price IS NOT NULL)::int AS con_precio
     FROM cars
     WHERE year IS NOT NULL
     GROUP BY year
     ORDER BY year ASC`
  );
  return rows.map((r) => ({
    anio: Number(r.anio),
    total: Number(r.total),
    con_precio: Number(r.con_precio),
  }));
}

/** Breakdown by fuel type (missing shown as "(sin dato)"). */
export async function getFuelTypeBreakdown(): Promise<CategoryCount[]> {
  return categoryBreakdown("fuel_type");
}

/** Breakdown by transmission. */
export async function getTransmissionBreakdown(): Promise<CategoryCount[]> {
  return categoryBreakdown("transmission");
}

/** Breakdown by body type. */
export async function getBodyTypeBreakdown(): Promise<CategoryCount[]> {
  return categoryBreakdown("body_type");
}

/** Breakdown by location (top N). */
export async function getLocationBreakdown(limit = 10): Promise<CategoryCount[]> {
  const rows = await query<{ name: string; value: number }>(
    `SELECT COALESCE(NULLIF(TRIM(location), ''), '(sin dato)') AS name,
            COUNT(*)::int AS value
     FROM cars
     GROUP BY 1
     ORDER BY value DESC, name ASC
     LIMIT $1`,
    [limit]
  );
  return rows.map((r) => ({ name: r.name, value: Number(r.value) }));
}

async function categoryBreakdown(column: string): Promise<CategoryCount[]> {
  // column is a hardcoded literal, never user input.
  const rows = await query<{ name: string; value: number }>(
    `SELECT COALESCE(NULLIF(TRIM(${column}), ''), '(sin dato)') AS name,
            COUNT(*)::int AS value
     FROM cars
     GROUP BY 1
     ORDER BY value DESC, name ASC`
  );
  return rows.map((r) => ({ name: r.name, value: Number(r.value) }));
}

/** Listings added over time (by created_at date). */
export async function getListingsOverTime(): Promise<
  { dia: string; total: number }[]
> {
  const rows = await query<{ dia: string; total: number }>(
    `SELECT created_at::date::text AS dia, COUNT(*)::int AS total
     FROM cars
     GROUP BY 1
     ORDER BY 1 ASC`
  );
  return rows.map((r) => ({ dia: r.dia, total: Number(r.total) }));
}

/**
 * Price histogram. Uses robust range (P1..P99 of prices) so extreme
 * outliers don't squash the chart; outliers reported separately.
 */
export async function getPriceHistogram(buckets = 8): Promise<
  { rango: string; total: number }[]
> {
  const bounds = await query<{ p1: number; p99: number; max_price: number; outliers: number }>(
    `SELECT
       (PERCENTILE_CONT(0.01) WITHIN GROUP (ORDER BY price))::float8 AS p1,
       (PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY price))::float8 AS p99,
       MAX(price)::float8 AS max_price,
       COUNT(*) FILTER (WHERE price > (SELECT (PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY price))::float8 FROM cars WHERE price IS NOT NULL))::int AS outliers
     FROM cars
     WHERE price IS NOT NULL`
  );
  const b = bounds[0];
  if (!b || b.p1 === null || b.p99 === null || b.p99 <= b.p1) return [];

  const n = Math.max(1, Math.floor(buckets));
  const rows = await query<{ bucket: number; total: number }>(
    `SELECT bucket, COUNT(*)::int AS total FROM (
       SELECT LEAST(
                GREATEST(
                  FLOOR((price::float8 - $1::float8) / NULLIF(($2::float8 - $1::float8) / $3::float8, 0)),
                  0
                ),
                $3::float8 - 1
              )::int AS bucket
       FROM cars
       WHERE price IS NOT NULL AND price::float8 >= $1::float8 AND price::float8 <= $2::float8
     ) s
     GROUP BY bucket
     ORDER BY bucket`,
    [b.p1, b.p99, n]
  );

  const width = (b.p99 - b.p1) / n;
  const counts = new Map(rows.map((r) => [Number(r.bucket), Number(r.total)]));
  const result: { rango: string; total: number }[] = [];
  for (let i = 0; i < n; i++) {
    const lo = b.p1 + i * width;
    const hi = b.p1 + (i + 1) * width;
    result.push({
      rango: `${shortMoney(lo)}–${shortMoney(hi)}`,
      total: counts.get(i) ?? 0,
    });
  }
  return result;
}

function shortMoney(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${Math.round(v / 1_000)}k`;
  return `$${Math.round(v)}`;
}

// ---------------------------------------------------------------------------
// Cars listing with filters (for /cars and /api/cars)
// ---------------------------------------------------------------------------

export type CarFilters = {
  make?: string | null;
  model?: string | null;
  bodyType?: string | null;
  fuelType?: string | null;
  transmission?: string | null;
  location?: string | null;
  year?: number | null;
  yearMin?: number | null;
  yearMax?: number | null;
  priceMin?: number | null;
  priceMax?: number | null;
  mileageMax?: number | null;
  search?: string | null;
  sort?: string | null;
  order?: "asc" | "desc";
  limit?: number;
  offset?: number;
};

const CAR_SORT_COLUMNS = new Set([
  "id_car",
  "id_raw_car_data",
  "make",
  "model",
  "trim",
  "year",
  "price",
  "mileage",
  "fuel_type",
  "transmission",
  "color",
  "location",
  "created_at",
  "body_type",
]);

export async function getCars(
  f: CarFilters
): Promise<{ rows: Record<string, unknown>[]; total: number }> {
  const where: string[] = [];
  const params: unknown[] = [];

  const add = (clause: string, value: unknown) => {
    params.push(value);
    where.push(clause.replace("?", `$${params.length}`));
  };

  if (f.make) add("make ILIKE ?", `%${f.make}%`);
  if (f.model) add("model ILIKE ?", `%${f.model}%`);
  if (f.bodyType) add("body_type ILIKE ?", `%${f.bodyType}%`);
  if (f.fuelType) add("fuel_type ILIKE ?", `%${f.fuelType}%`);
  if (f.transmission) add("transmission ILIKE ?", `%${f.transmission}%`);
  if (f.location) add("location ILIKE ?", `%${f.location}%`);
  if (f.year != null) add("year = ?", f.year);
  if (f.yearMin != null) add("year >= ?", f.yearMin);
  if (f.yearMax != null) add("year <= ?", f.yearMax);
  if (f.priceMin != null) add("price >= ?", f.priceMin);
  if (f.priceMax != null) add("price <= ?", f.priceMax);
  if (f.mileageMax != null) add("mileage <= ?", f.mileageMax);

  if (f.search && f.search.trim()) {
    const s = `%${f.search.trim()}%`;
    params.push(s);
    const idx = params.length;
    where.push(
      `(make::text ILIKE $${idx} OR model::text ILIKE $${idx} OR trim::text ILIKE $${idx}
        OR location::text ILIKE $${idx} OR color::text ILIKE $${idx} OR fuel_type::text ILIKE $${idx}
        OR transmission::text ILIKE $${idx} OR body_type::text ILIKE $${idx})`
    );
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const totalRows = await query<{ count: number }>(
    `SELECT COUNT(*)::int AS count FROM cars ${whereSql}`,
    params
  );
  const total = totalRows[0]?.count ?? 0;

  const sort = f.sort && CAR_SORT_COLUMNS.has(f.sort) ? f.sort : "id_car";
  const order = f.order === "desc" ? "DESC" : "ASC";
  const limit = clampInt(f.limit ?? 50, 1, 500);
  const offset = clampInt(f.offset ?? 0, 0, Number.MAX_SAFE_INTEGER);

  const rows = await query(
    `SELECT * FROM cars ${whereSql} ORDER BY ${quoteIdentSafe(sort)} ${order} NULLS LAST
     LIMIT ${limit} OFFSET ${offset}`,
    params
  );

  return { rows, total };
}

function quoteIdentSafe(s: string): string {
  return '"' + s.replace(/"/g, '""') + '"';
}

function clampInt(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, Math.floor(v)));
}

/** Distinct values for filter dropdowns. */
export async function getCarFilterOptions(): Promise<{
  makes: string[];
  bodyTypes: string[];
  fuelTypes: string[];
  transmissions: string[];
}> {
  const [makes, bodyTypes, fuelTypes, transmissions] = await Promise.all([
    distinctValues("make"),
    distinctValues("body_type"),
    distinctValues("fuel_type"),
    distinctValues("transmission"),
  ]);
  return { makes, bodyTypes, fuelTypes, transmissions };
}

async function distinctValues(column: string): Promise<string[]> {
  const rows = await query<{ v: string }>(
    `SELECT DISTINCT ${column} AS v FROM cars WHERE ${column} IS NOT NULL AND TRIM(${column}) <> '' ORDER BY 1`
  );
  return rows.map((r) => String(r.v));
}
