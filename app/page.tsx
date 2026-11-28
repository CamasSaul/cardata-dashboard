import {
  Card,
  Grid,
  Title,
  Text,
  Metric,
  BadgeDelta,
  Flex,
  Callout,
} from "@/components/ui";
import { RiDatabase2Line } from "@remixicon/react";
import { isDbConfigured } from "@/lib/db";
import {
  getCarKpis,
  getTopMakes,
  getPriceByMake,
  getListingsByYear,
  getListingsOverTime,
  getPriceHistogram,
  getMexicanStatesCovered,
} from "@/lib/cars";
import { formatMXN, formatInt, formatKm, formatDateTime } from "@/lib/format";
import {
  CategoryBarChart,
  CategoryDonut,
  MoneyBarChart,
  TimeAreaChart,
} from "@/components/Charts";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function OverviewPage() {
  if (!isDbConfigured()) {
    return <DbNotConfigured />;
  }

  let data;
  try {
    const [
      kpis,
      topMakes,
      priceByMake,
      listingsByYear,
      overTime,
      priceHistogram,
      statesCovered,
    ] = await Promise.all([
      getCarKpis(),
      getTopMakes(10),
      getPriceByMake(10),
      getListingsByYear(),
      getListingsOverTime(),
      getPriceHistogram(8),
      getMexicanStatesCovered(),
    ]);
    data = {
      kpis,
      topMakes,
      priceByMake,
      listingsByYear,
      overTime,
      priceHistogram,
      statesCovered,
    };
  } catch (err) {
    return <DbError message={err instanceof Error ? err.message : String(err)} />;
  }

  const { kpis, statesCovered } = data;

  const yearSeries = data.listingsByYear.map((y) => ({
    Anio: String(y.anio),
    Anuncios: y.total,
    "Con precio": y.con_precio,
  }));

  const overTimeSeries = data.overTime.map((d) => ({
    Dia: d.dia,
    Anuncios: d.total,
  }));

  return (
    <>
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Title className="text-tremor-content-strong">Resumen del inventario</Title>
          <Text>Todo lo que hay en la base de datos Neon, en vivo.</Text>
        </div>
        <Flex className="w-fit gap-2" justifyContent="end">
          <RiDatabase2Line className="h-4 w-4 text-tremor-content-subtle" />
          <Text className="text-xs">
            Actualizado: {formatDateTime(kpis.ultima_actualizacion)}
          </Text>
        </Flex>
      </div>

      {/* KPIs */}
      <Grid numItemsSm={2} numItemsLg={4} className="mt-6 gap-4">
        <Card>
          <Text>Total de autos</Text>
          <Metric>{formatInt(kpis.total)}</Metric>
          <Flex className="mt-2" justifyContent="start">
            <BadgeDelta deltaType="increase">+{formatInt(kpis.nuevos_24h)} en 24h</BadgeDelta>
          </Flex>
        </Card>
        <Card>
          <Text>Precio mediano</Text>
          <Metric>{formatMXN(kpis.precio_mediana)}</Metric>
          <Text className="mt-2">Promedio: {formatMXN(kpis.precio_promedio)}</Text>
        </Card>
        <Card>
          <Text>Estados de México</Text>
          <Metric>{formatInt(statesCovered.length)}</Metric>
          <Text className="mt-2">
            con datos · de 32
            {statesCovered.length > 0 ? ` · ${statesCovered.slice(0, 3).join(", ")}…` : ""}
          </Text>
        </Card>
        <Card>
          <Text>Marcas / Modelos</Text>
          <Metric>
            {formatInt(kpis.marcas)} / {formatInt(kpis.modelos)}
          </Metric>
          <Text className="mt-2">Km promedio: {formatKm(kpis.km_promedio)}</Text>
        </Card>
      </Grid>

      {/* Charts */}
      <Grid numItemsSm={1} numItemsLg={2} className="mt-6 gap-4">
        <Card>
          <Title>Autos por marca</Title>
          <Text>Top 10 por cantidad</Text>
          <CategoryDonut data={data.topMakes} variant="donut" showLegend />
        </Card>
        <Card>
          <Title>Precio mediano por marca</Title>
          <Text>Top 10 por volumen · MXN</Text>
          <MoneyBarChart data={data.priceByMake} />
        </Card>
        <Card>
          <Title>Distribución de precios</Title>
          <Text>Histograma vertical robusto (P1–P99) · MXN</Text>
          <CategoryBarChart data={data.priceHistogram} category="rango" value="total" layout="horizontal" />
        </Card>
        <Card>
          <Title>Autos por año del modelo</Title>
          <CategoryBarChart data={yearSeries} category="Anio" value="Anuncios" layout="vertical" />
        </Card>
      </Grid>

      <Card className="mt-6">
        <Title>Anuncios agregados a la base de datos</Title>
        <Text>Por día de created_at</Text>
        <TimeAreaChart data={overTimeSeries} index="Dia" categories={["Anuncios"]} />
      </Card>

    </>
  );
}

function DbNotConfigured() {
  return (
    <Callout title="Base de datos no configurada" color="rose">
      Define <code>DATABASE_URL</code> o las variables <code>NEON_HOST</code>,{" "}
      <code>NEON_PORT</code>, <code>NEON_DB</code>, <code>NEON_USER</code> y{" "}
      <code>NEON_PASSWORD</code>. En producción (Vercel) cárgalas en las
      variables de entorno del proyecto.
    </Callout>
  );
}

function DbError({ message }: { message: string }) {
  return (
    <Callout title="No se pudo conectar a la base de datos" color="rose">
      {message}
    </Callout>
  );
}
