import {
  Card,
  Grid,
  Title,
  Text,
  Metric,
  Callout,
  Badge,
} from "@/components/ui";
import { isDbConfigured } from "@/lib/db";
import {
  listMakes,
  listModels,
  getBrandSummary,
  getTopModelsByMake,
  getTopModelsByPrice,
  getPresenceByState,
  getModelSummary,
  getPriceRegression,
  getModelPricePoints,
  type BrandSummary,
  type ModelSummary,
  type Regression,
} from "@/lib/analysis";
import { formatMXN, formatInt, formatKm, formatPercent } from "@/lib/format";
import { CategoryDonut, CategoryBarChart, RegressionScatter } from "@/components/Charts";
import MexicoChoropleth from "@/components/MexicoChoropleth";
import AnalysisSelectors from "@/components/AnalysisSelectors";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type SearchParams = { [key: string]: string | string[] | undefined };

function str(v: string | string[] | undefined): string | null {
  if (Array.isArray(v)) return v[0] ?? null;
  const s = v?.trim();
  return s ? s : null;
}

export default async function AnalysisPage({ searchParams }: { searchParams: SearchParams }) {
  if (!isDbConfigured()) {
    return (
      <Callout title="Base de datos no configurada" color="rose">
        Define DATABASE_URL o las variables NEON_*.
      </Callout>
    );
  }

  const make = str(searchParams.make);
  const model = str(searchParams.model);

  let makes: string[] = [];
  let models: string[] = [];
  try {
    makes = await listMakes();
    if (make) models = await listModels(make);
  } catch (err) {
    return (
      <Callout title="No se pudo conectar a la base de datos" color="rose">
        {err instanceof Error ? err.message : String(err)}
      </Callout>
    );
  }

  // Ignore a model that doesn't belong to the chosen make.
  const validModel = model && models.some((m) => m.toLowerCase() === model.toLowerCase()) ? model : null;

  return (
    <>
      <Title className="text-tremor-content-strong">Análisis</Title>
      <Text>Analiza por marca y, opcionalmente, por modelo. Todo en vivo desde Neon.</Text>

      <Card className="mt-6">
        <AnalysisSelectors makes={makes} models={models} make={make} model={validModel} />
      </Card>

      {!make && (
        <Card className="mt-6">
          <Text>Elige una <strong>marca</strong> para ver su resumen, modelos top, presencia por estado y, si eliges modelo, la regresión de precio.</Text>
        </Card>
      )}

      {make && <BrandSection make={make} />}

      {make && validModel && <ModelSection make={make} model={validModel} />}
    </>
  );
}

// ---------------------------------------------------------------------------
// Marca
// ---------------------------------------------------------------------------

async function BrandSection({ make }: { make: string }) {
  let summary: BrandSummary | null = null;
  let topPresent: Awaited<ReturnType<typeof getTopModelsByMake>> = [];
  let topPriced: Awaited<ReturnType<typeof getTopModelsByPrice>> = [];
  let presence: Awaited<ReturnType<typeof getPresenceByState>> = [];

  try {
    [summary, topPresent, topPriced, presence] = await Promise.all([
      getBrandSummary(make),
      getTopModelsByMake(make, 10),
      getTopModelsByPrice(make, 10),
      getPresenceByState(make),
    ]);
  } catch (err) {
    return (
      <Callout className="mt-6" title="Error al analizar la marca" color="rose">
        {err instanceof Error ? err.message : String(err)}
      </Callout>
    );
  }

  if (!summary) {
    return (
      <Callout className="mt-6" title="Sin datos" color="amber">
        No hay autos de la marca <strong>{make}</strong>.
      </Callout>
    );
  }

  return (
    <section className="mt-6 space-y-4">
      <Title className="capitalize">Marca: {summary.make}</Title>

      {/* Resumen de la marca */}
      <Grid numItemsSm={2} numItemsLg={4} className="gap-4">
        <Card>
          <Text>Total autos</Text>
          <Metric>{formatInt(summary.total)}</Metric>
        </Card>
        <Card>
          <Text>Precio mediano</Text>
          <Metric>{formatMXN(summary.precio_mediana)}</Metric>
          <Text className="mt-2">Promedio: {formatMXN(summary.precio_promedio)}</Text>
        </Card>
        <Card>
          <Text>Modelos distintos</Text>
          <Metric>{formatInt(summary.modelos)}</Metric>
        </Card>
        <Card>
          <Text>Estados de México</Text>
          <Metric>{formatInt(summary.estados)}</Metric>
          <Text className="mt-2">de 32 con datos</Text>
        </Card>
      </Grid>

      <Grid numItemsSm={2} numItemsLg={4} className="gap-4">
        <Card>
          <Text>Rango de precio</Text>
          <Text className="mt-1 font-semibold">
            {formatMXN(summary.precio_min)} – {formatMXN(summary.precio_max)}
          </Text>
          <Text className="mt-1 text-xs">Con precio: {formatPercent(pctOf(summary.con_precio, summary.total))}</Text>
        </Card>
        <Card>
          <Text>Kilometraje promedio</Text>
          <Text className="mt-1 font-semibold">{formatKm(summary.km_promedio)}</Text>
          <Text className="mt-1 text-xs">Con km: {formatPercent(pctOf(summary.con_kilometraje, summary.total))}</Text>
        </Card>
        <Card>
          <Text>Años del modelo</Text>
          <Text className="mt-1 font-semibold">
            {summary.anio_min ?? "—"} – {summary.anio_max ?? "—"}
          </Text>
          <Text className="mt-1 text-xs">Con año: {formatPercent(pctOf(summary.con_anio, summary.total))}</Text>
        </Card>
        <Card>
          <Text>Con precio / km</Text>
          <Text className="mt-1 font-semibold">
            {formatPercent(pctOf(summary.con_precio, summary.total))} / {formatPercent(pctOf(summary.con_kilometraje, summary.total))}
          </Text>
        </Card>
      </Grid>

      <Grid numItemsSm={1} numItemsLg={2} className="gap-4">
        <Card>
          <Title>Top modelos más presentes</Title>
          <Text>Por cantidad de anuncios · donut</Text>
          {topPresent.length ? (
            <CategoryDonut data={topPresent} variant="donut" showLegend />
          ) : (
            <Text className="mt-4">Sin datos.</Text>
          )}
        </Card>
        <Card>
          <Title>Top modelos más cotizados</Title>
          <Text>Por precio mediano · MXN · barras</Text>
          {topPriced.length ? (
            <CategoryBarChart data={topPriced} category="name" value="value" layout="horizontal" />
          ) : (
            <Text className="mt-4">Sin datos.</Text>
          )}
        </Card>
      </Grid>

      <Card>
        <Title>Presencia en los diferentes estados</Title>
        <Text>Autos de {summary.make} por estado de México (inferido de ubicación)</Text>
        {presence.length ? (
          <Grid numItemsSm={1} numItemsLg={2} className="mt-4 gap-4">
            <div>
              <Text className="mb-1 text-xs text-tremor-content-subtle">Lista</Text>
              <CategoryBarChart data={presence} category="name" value="value" layout="horizontal" className="h-[420px]" />
            </div>
            <div>
              <Text className="mb-1 text-xs text-tremor-content-subtle">Mapa de la República</Text>
              <MexicoChoropleth data={presence} valueLabel="autos" height={380} />
            </div>
          </Grid>
        ) : (
          <Text className="mt-4">No se pudo inferir estado de México para esta marca.</Text>
        )}
      </Card>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Marca + Modelo
// ---------------------------------------------------------------------------

async function ModelSection({ make, model }: { make: string; model: string }) {
  let summary: ModelSummary | null = null;
  let presence: Awaited<ReturnType<typeof getPresenceByState>> = [];
  let regression: Regression | null = null;
  let rawPoints: { Anio: number; Precio: number }[] = [];

  try {
    [summary, presence, regression, rawPoints] = await Promise.all([
      getModelSummary(make, model),
      getPresenceByState(make, model),
      getPriceRegression(make, model),
      getModelPricePoints(make, model),
    ]);
  } catch (err) {
    return (
      <Callout className="mt-6" title="Error al analizar el modelo" color="rose">
        {err instanceof Error ? err.message : String(err)}
      </Callout>
    );
  }

  if (!summary) {
    return (
      <Callout className="mt-6" title="Sin datos" color="amber">
        No hay autos <strong className="capitalize">{make} {model}</strong>.
      </Callout>
    );
  }

  const scatterData = rawPoints.map((p) => ({ Anio: p.Anio, Precio: p.Precio, serie: "Precio" }));

  return (
    <section className="mt-8 space-y-4">
      <Title className="capitalize">Modelo: {summary.make} {summary.model}</Title>

      {/* Resumen del modelo */}
      <Grid numItemsSm={2} numItemsLg={4} className="gap-4">
        <Card>
          <Text>Total autos</Text>
          <Metric>{formatInt(summary.total)}</Metric>
        </Card>
        <Card>
          <Text>Precio mediano</Text>
          <Metric>{formatMXN(summary.precio_mediana)}</Metric>
          <Text className="mt-2">Promedio: {formatMXN(summary.precio_promedio)}</Text>
        </Card>
        <Card>
          <Text>Rango de precio</Text>
          <Text className="mt-1 font-semibold">{formatMXN(summary.precio_min)} – {formatMXN(summary.precio_max)}</Text>
        </Card>
        <Card>
          <Text>Estados de México</Text>
          <Metric>{formatInt(summary.estados)}</Metric>
        </Card>
      </Grid>

      {/* Regresión de precio según año del modelo */}
      <Card>
        <Title>Regresión de precio según año del modelo</Title>
        <Text>
          Mínimos cuadrados: precio ≈ {regression?.intercept !== null && regression?.intercept !== undefined ? formatMXN(regression.intercept) : "—"}{" "}
          + {regression?.slope !== null && regression?.slope !== undefined ? `${formatMXN(regression.slope)}/año` : "—"}
        </Text>

        {regression?.available ? (
          <>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge color="blue">n = {formatInt(regression.n)}</Badge>
              <Badge color="slate">pendiente = {formatMXN(regression.slope)}/año</Badge>
              <Badge color="slate">intercepto = {formatMXN(regression.intercept)}</Badge>
              <Badge color={r2Color(regression.r2)}>R² = {regression.r2 !== null ? regression.r2.toFixed(3) : "—"}</Badge>
              <Badge color="slate">
                años {regression.x_min ?? "—"}–{regression.x_max ?? "—"}
              </Badge>
            </div>
            <RegressionScatter data={scatterData} x="Anio" y="Precio" category="serie" />
          </>
        ) : (
          <Callout className="mt-4" color="amber" title="Regresión no disponible">
            Se necesitan al menos 2 autos con precio y año, y variación en el año, para ajustar la regresión.
            {regression ? ` (n=${formatInt(regression.n)})` : ""}
          </Callout>
        )}
      </Card>

      {/* Presencia en estados */}
      <Card>
        <Title>Presencia en estados</Title>
        <Text>Autos de {summary.make} {summary.model} por estado de México</Text>
        {presence.length ? (
          <Grid numItemsSm={1} numItemsLg={2} className="mt-4 gap-4">
            <div>
              <Text className="mb-1 text-xs text-tremor-content-subtle">Lista</Text>
              <CategoryBarChart data={presence} category="name" value="value" layout="horizontal" className="h-[420px]" />
            </div>
            <div>
              <Text className="mb-1 text-xs text-tremor-content-subtle">Mapa de la República</Text>
              <MexicoChoropleth data={presence} valueLabel="autos" height={380} />
            </div>
          </Grid>
        ) : (
          <Text className="mt-4">No se pudo inferir estado de México para este modelo.</Text>
        )}
      </Card>
    </section>
  );
}

// ---------------------------------------------------------------------------

function pctOf(have: number, total: number): number {
  return total > 0 ? (have / total) * 100 : 0;
}

function r2Color(r2: number | null): "emerald" | "amber" | "rose" | "slate" {
  if (r2 === null) return "slate";
  if (r2 >= 0.5) return "emerald";
  if (r2 >= 0.2) return "amber";
  return "rose";
}
