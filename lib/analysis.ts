import { query } from "./db";
import { mexicanStatesCovered, inferMexicanState, type MexicanState } from "./mexico";
import type { CategoryCount } from "./cars";

/** Case-insensitive exact match helper. */
const MAKE_MATCH = "lower(make) = lower($1)";

// ---------------------------------------------------------------------------
// Selector options
// ---------------------------------------------------------------------------

/** Distinct makes (non-null, trimmed), alphabetical. */
export async function listMakes(): Promise<string[]> {
  const rows = await query<{ make: string }>(
    `SELECT DISTINCT make FROM cars
     WHERE make IS NOT NULL AND TRIM(make) <> ''
     ORDER BY make ASC`
  );
  return rows.map((r) => r.make);
}

/** Distinct models for a make, alphabetical. */
export async function listModels(make: string): Promise<string[]> {
  const rows = await query<{ model: string }>(
    `SELECT DISTINCT model FROM cars
     WHERE ${MAKE_MATCH}
       AND model IS NOT NULL AND TRIM(model) <> ''
     ORDER BY model ASC`,
    [make]
  );
  return rows.map((r) => r.model);
}

// ---------------------------------------------------------------------------
// Brand ("marca") analysis
// ---------------------------------------------------------------------------

export type BrandSummary = {
  make: string;
  total: number;
  con_precio: number;
  precio_mediana: number | null;
  precio_promedio: number | null;
  precio_min: number | null;
  precio_max: number | null;
  con_kilometraje: number;
  km_promedio: number | null;
  con_anio: number;
  anio_min: number | null;
  anio_max: number | null;
  modelos: number;
  /** distinct Mexican states where this brand appears */
  estados: number;
};

export async function getBrandSummary(make: string): Promise<BrandSummary | null> {
  const rows = await query<Record<string, number | string | null>>(
    `SELECT
       COUNT(*)::int AS total,
       COUNT(*) FILTER (WHERE price IS NOT NULL)::int AS con_precio,
       (PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY price))::float8 AS precio_mediana,
       AVG(price)::float8 AS precio_promedio,
       MIN(price)::float8 AS precio_min,
       MAX(price)::float8 AS precio_max,
       COUNT(*) FILTER (WHERE mileage IS NOT NULL)::int AS con_kilometraje,
       AVG(mileage)::float8 AS km_promedio,
       COUNT(*) FILTER (WHERE year IS NOT NULL)::int AS con_anio,
       MIN(year)::int AS anio_min,
       MAX(year)::int AS anio_max,
       COUNT(DISTINCT model)::int AS modelos
     FROM cars
     WHERE ${MAKE_MATCH}`,
    [make]
  );
  const r = rows[0];
  const total = Number(r?.total ?? 0);
  if (total === 0) return null;

  const states = await getPresenceByState(make);
  return {
    make,
    total,
    con_precio: Number(r?.con_precio ?? 0),
    precio_mediana: numOrNull(r?.precio_mediana),
    precio_promedio: numOrNull(r?.precio_promedio),
    precio_min: numOrNull(r?.precio_min),
    precio_max: numOrNull(r?.precio_max),
    con_kilometraje: Number(r?.con_kilometraje ?? 0),
    km_promedio: numOrNull(r?.km_promedio),
    con_anio: Number(r?.con_anio ?? 0),
    anio_min: numOrNull(r?.anio_min),
    anio_max: numOrNull(r?.anio_max),
    modelos: Number(r?.modelos ?? 0),
    estados: states.length,
  };
}

/** Top models by presence (count), for a make. */
export async function getTopModelsByMake(make: string, limit = 10): Promise<CategoryCount[]> {
  const rows = await query<{ name: string; value: number }>(
    `SELECT COALESCE(NULLIF(TRIM(model), ''), '(sin modelo)') AS name, COUNT(*)::int AS value
     FROM cars
     WHERE ${MAKE_MATCH}
     GROUP BY 1
     ORDER BY value DESC, name ASC
     LIMIT $2`,
    [make, limit]
  );
  return rows.map((r) => ({ name: r.name, value: Number(r.value) }));
}

/** Top models by price (median price, only listings with price), for a make. */
export async function getTopModelsByPrice(make: string, limit = 10): Promise<CategoryCount[]> {
  const rows = await query<{ name: string; value: number }>(
    `SELECT model AS name,
            (PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY price))::float8 AS value
     FROM cars
     WHERE ${MAKE_MATCH}
       AND model IS NOT NULL AND TRIM(model) <> '' AND price IS NOT NULL
     GROUP BY model
     ORDER BY value DESC, name ASC
     LIMIT $2`,
    [make, limit]
  );
  return rows.map((r) => ({ name: r.name, value: Number(r.value) }));
}

// ---------------------------------------------------------------------------
// Geographic presence (Mexican states)
// ---------------------------------------------------------------------------

/** Count listings per inferred Mexican state for a make (and optional model). */
export async function getPresenceByState(make: string, model?: string | null): Promise<CategoryCount[]> {
  const params: unknown[] = [make];
  let where = `${MAKE_MATCH} AND location IS NOT NULL AND TRIM(location) <> ''`;
  if (model) {
    params.push(model);
    where += ` AND lower(model) = lower($${params.length})`;
  }
  const rows = await query<{ location: string }>(`SELECT location FROM cars WHERE ${where}`, params);

  const counts = new Map<MexicanState, number>();
  for (const r of rows) {
    const st = inferMexicanState(r.location);
    if (st) counts.set(st, (counts.get(st) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
}

// ---------------------------------------------------------------------------
// Model ("marca + modelo") analysis
// ---------------------------------------------------------------------------

export type ModelSummary = {
  make: string;
  model: string;
  total: number; // TotalAutos
  precio_mediana: number | null; // Precio Mediano
  precio_promedio: number | null;
  precio_min: number | null;
  precio_max: number | null;
  con_kilometraje: number;
  km_promedio: number | null;
  con_anio: number;
  anio_min: number | null;
  anio_max: number | null;
  estados: number;
};

export async function getModelSummary(make: string, model: string): Promise<ModelSummary | null> {
  const rows = await query<Record<string, number | string | null>>(
    `SELECT
       COUNT(*)::int AS total,
       (PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY price))::float8 AS precio_mediana,
       AVG(price)::float8 AS precio_promedio,
       MIN(price)::float8 AS precio_min,
       MAX(price)::float8 AS precio_max,
       COUNT(*) FILTER (WHERE mileage IS NOT NULL)::int AS con_kilometraje,
       AVG(mileage)::float8 AS km_promedio,
       COUNT(*) FILTER (WHERE year IS NOT NULL)::int AS con_anio,
       MIN(year)::int AS anio_min,
       MAX(year)::int AS anio_max
     FROM cars
     WHERE ${MAKE_MATCH} AND lower(model) = lower($2)`,
    [make, model]
  );
  const r = rows[0];
  const total = Number(r?.total ?? 0);
  if (total === 0) return null;

  const states = await getPresenceByState(make, model);
  return {
    make,
    model,
    total,
    precio_mediana: numOrNull(r?.precio_mediana),
    precio_promedio: numOrNull(r?.precio_promedio),
    precio_min: numOrNull(r?.precio_min),
    precio_max: numOrNull(r?.precio_max),
    con_kilometraje: Number(r?.con_kilometraje ?? 0),
    km_promedio: numOrNull(r?.km_promedio),
    con_anio: Number(r?.con_anio ?? 0),
    anio_min: numOrNull(r?.anio_min),
    anio_max: numOrNull(r?.anio_max),
    estados: states.length,
  };
}

// ---------------------------------------------------------------------------
// Price regression vs model year
// ---------------------------------------------------------------------------
/** Raw individual listings (year, price) for scatter plots; only non-null. */
export async function getModelPricePoints(make: string, model: string): Promise<{ Anio: number; Precio: number }[]> {
  const rows = await query<{ anio: number; precio: number }>(
    `SELECT year::int AS anio, price::float8 AS precio
     FROM cars
     WHERE ${MAKE_MATCH} AND lower(model) = lower($2)
       AND year IS NOT NULL AND price IS NOT NULL
     ORDER BY year ASC`,
    [make, model]
  );
  return rows.map((r) => ({ Anio: Number(r.anio), Precio: Number(r.precio) }));
}



export type RegressionPoint = {
  anio: number;
  precio: number | null; // actual median price that year
  regresion: number | null; // fitted value a + b*anio
};

export type Regression = {
  make: string;
  model: string;
  /** number of listings used (price + year not null) */
  n: number;
  slope: number | null; // b: MXN per year
  intercept: number | null; // a
  r2: number | null; // coefficient of determination
  x_min: number | null;
  x_max: number | null;
  points: RegressionPoint[];
  /** true if regression could be computed (n >= 2 and variance in years) */
  available: boolean;
};

export async function getPriceRegression(make: string, model: string): Promise<Regression> {
  // Postgres native least-squares regression aggregates.
  const regRows = await query<Record<string, number | null>>(
    `WITH pts AS (
       SELECT year::float8 AS x, price::float8 AS y
       FROM cars
       WHERE ${MAKE_MATCH} AND lower(model) = lower($2)
         AND year IS NOT NULL AND price IS NOT NULL
     )
     SELECT
       COUNT(*)::int AS n,
       regr_slope(y, x) AS slope,
       regr_intercept(y, x) AS intercept,
       regr_r2(y, x) AS r2,
       MIN(x)::int AS x_min,
       MAX(x)::int AS x_max
     FROM pts`,
    [make, model]
  );
  const reg = regRows[0] ?? {};
  const slope = numOrNull(reg.slope);
  const intercept = numOrNull(reg.intercept);

  // Actual median price per year.
  const yearRows = await query<{ anio: number; precio: number }>(
    `SELECT year::int AS anio,
            (PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY price))::float8 AS precio
     FROM cars
     WHERE ${MAKE_MATCH} AND lower(model) = lower($2)
       AND year IS NOT NULL AND price IS NOT NULL
     GROUP BY year
     ORDER BY year ASC`,
    [make, model]
  );

  const n = Number(reg.n ?? 0);
  const xMin = numOrNull(reg.x_min);
  const xMax = numOrNull(reg.x_max);

  // Union of observed years + range ends for a clean fitted line.
  const years = new Set<number>(yearRows.map((y) => Number(y.anio)));
  if (slope !== null && intercept !== null && xMin !== null && xMax !== null) {
    years.add(xMin);
    years.add(xMax);
  }
  const sortedYears = Array.from(years).sort((a, b) => a - b);
  const actual = new Map(yearRows.map((y) => [Number(y.anio), Number(y.precio)]));

  const points: RegressionPoint[] = sortedYears.map((anio) => ({
    anio,
    precio: actual.has(anio) ? actual.get(anio)! : null,
    regresion: slope !== null && intercept !== null ? intercept + slope * anio : null,
  }));

  return {
    make,
    model,
    n,
    slope,
    intercept,
    r2: numOrNull(reg.r2),
    x_min: xMin,
    x_max: xMax,
    points,
    available: n >= 2 && slope !== null && intercept !== null,
  };
}

// ---------------------------------------------------------------------------

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export { mexicanStatesCovered };
