"use client";

import {
  AreaChart,
  BarChart,
  BarList,
  DonutChart,
  Legend,
  LineChart,
  ScatterChart,
  type ValueFormatter,
} from "@/components/ui";
import { formatMXNCompact, formatInt } from "@/lib/format";

const intFormatter: ValueFormatter = (v) => formatInt(v);
const moneyFormatter: ValueFormatter = (v) => formatMXNCompact(v);

// ---------------------------------------------------------------------------
// Conteos (cantidad de anuncios)
// ---------------------------------------------------------------------------

export function CategoryBarChart({
  data,
  category = "name",
  value = "value",
  layout = "horizontal",
  className,
}: {
  data: Record<string, string | number>[];
  category?: string;
  value?: string;
  layout?: "horizontal" | "vertical";
  className?: string;
}) {
  return (
    <BarChart
      className={className ?? "mt-4 h-72"}
      data={data}
      index={category}
      categories={[value]}
      colors={["blue"]}
      valueFormatter={intFormatter}
      layout={layout}
      showLegend={false}
      yAxisWidth={layout === "horizontal" ? 110 : 56}
    />
  );
}

export function CategoryBarList({
  data,
  className,
}: {
  data: { name: string; value: number }[];
  className?: string;
}) {
  return <BarList data={data} className={className ?? "mt-4"} valueFormatter={intFormatter} />;
}

const CATEGORY_COLORS = [
  "blue",
  "cyan",
  "indigo",
  "violet",
  "fuchsia",
  "emerald",
  "amber",
  "rose",
  "slate",
];

export function CategoryDonut({
  data,
  index = "name",
  category = "value",
  variant = "donut",
  showLegend = false,
  className,
}: {
  data: Record<string, string | number>[];
  /** Nombre del campo con la etiqueta. */
  index?: string;
  /** Nombre del campo con el valor numérico. */
  category?: string;
  /** "pie" = circular completo; "donut" = con hueco. */
  variant?: "donut" | "pie";
  /** Mostrar referencia de colores (leyenda) con las categorías. */
  showLegend?: boolean;
  className?: string;
}) {
  const categories = data.map((d) => String(d[index] ?? ""));
  return (
    <div className="mt-4">
      <DonutChart
        className={className ?? "h-56"}
        data={data}
        category={category}
        index={index}
        variant={variant}
        colors={CATEGORY_COLORS}
        valueFormatter={intFormatter}
      />
      {showLegend && (
        <Legend
          categories={categories}
          colors={CATEGORY_COLORS}
          className="mt-3 justify-center"
          enableLegendSlider
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Dinero
// ---------------------------------------------------------------------------

export function MoneyBarChart({
  data,
  category = "name",
  value = "value",
  className,
}: {
  data: Record<string, string | number>[];
  category?: string;
  value?: string;
  className?: string;
}) {
  return (
    <BarChart
      className={className ?? "mt-4 h-72"}
      data={data}
      index={category}
      categories={[value]}
      colors={["emerald"]}
      valueFormatter={moneyFormatter}
      showLegend={false}
      yAxisWidth={70}
    />
  );
}

export function MoneyBarList({
  data,
  className,
}: {
  data: { name: string; value: number }[];
  className?: string;
}) {
  return <BarList data={data} className={className ?? "mt-4"} valueFormatter={moneyFormatter} />;
}

// ---------------------------------------------------------------------------
// Series de tiempo
// ---------------------------------------------------------------------------

export function TimeAreaChart({
  data,
  index,
  categories,
  valueFormatter = intFormatter,
  className,
}: {
  data: Record<string, string | number>[];
  index: string;
  categories: string[];
  valueFormatter?: ValueFormatter;
  className?: string;
}) {
  return (
    <AreaChart
      className={className ?? "mt-4 h-72"}
      data={data}
      index={index}
      categories={categories}
      valueFormatter={valueFormatter}
      showLegend={categories.length > 1}
    />
  );
}

// ---------------------------------------------------------------------------
// Regresión lineal (precio vs año del modelo)
// ---------------------------------------------------------------------------

export function RegressionChart({
  data,
  index = "anio",
  categories = ["Precio", "Regresión"],
  className,
}: {
  data: Record<string, string | number | null>[];
  index?: string;
  categories?: string[];
  className?: string;
}) {
  return (
    <LineChart
      className={className ?? "mt-4 h-72"}
      data={data}
      index={index}
      categories={categories}
      colors={["blue", "rose"]}
      valueFormatter={moneyFormatter}
      yAxisWidth={70}
      showLegend
      connectNulls
    />
  );
}


// ---------------------------------------------------------------------------
// Scatter plot (año vs precio) para regresión
// ---------------------------------------------------------------------------

export function RegressionScatter({
  data,
  x = "Anio",
  y = "Precio",
  category = "serie",
  className,
}: {
  data: Record<string, string | number>[];
  x?: string;
  y?: string;
  category?: string;
  className?: string;
}) {
  return (
    <ScatterChart
      className={className ?? "mt-4 h-72"}
      data={data}
      x={x}
      y={y}
      category={category}
      colors={["blue", "rose"]}
      valueFormatter={{ x: intFormatter, y: moneyFormatter }}
      yAxisWidth={70}
      showLegend={false}
      showOpacity
      autoMinXValue
      allowDecimals={false}
    />
  );
}
