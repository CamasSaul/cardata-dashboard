import Link from "next/link";
import {
  Card,
  Title,
  Text,
  Table,
  TableHead,
  TableRow,
  TableHeaderCell,
  TableBody,
  TableCell,
  Badge,
  Callout,
  Flex,
} from "@/components/ui";
import { isDbConfigured } from "@/lib/db";
import { getCars, getCarFilterOptions, type CarFilters } from "@/lib/cars";
import { formatMXN, formatInt, formatKm, formatDateTime } from "@/lib/format";
import CarsFilters from "@/components/CarsFilters";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const PAGE_SIZE = 50;

type SearchParams = { [key: string]: string | string[] | undefined };

function str(v: string | string[] | undefined): string | null {
  if (Array.isArray(v)) return v[0] ?? null;
  return v ?? null;
}

function numParam(v: string | string[] | undefined): number | null {
  const s = str(v);
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export default async function CarsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  if (!isDbConfigured()) {
    return (
      <Callout title="Base de datos no configurada" color="rose">
        Define DATABASE_URL o las variables NEON_* para ver los autos.
      </Callout>
    );
  }

  const page = Math.max(1, numParam(searchParams.page) ?? 1);
  const sort = str(searchParams.sort);
  const order = str(searchParams.order) === "desc" ? "desc" : "asc";

  const filters: CarFilters = {
    make: str(searchParams.make),
    model: str(searchParams.model),
    bodyType: str(searchParams.body_type),
    fuelType: str(searchParams.fuel_type),
    transmission: str(searchParams.transmission),
    location: str(searchParams.location),
    yearMin: numParam(searchParams.year_min),
    yearMax: numParam(searchParams.year_max),
    priceMin: numParam(searchParams.price_min),
    priceMax: numParam(searchParams.price_max),
    search: str(searchParams.search),
    sort,
    order,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  };

  let result;
  let options;
  try {
    [result, options] = await Promise.all([getCars(filters), getCarFilterOptions()]);
  } catch (err) {
    return (
      <Callout title="No se pudo conectar a la base de datos" color="rose">
        {err instanceof Error ? err.message : String(err)}
      </Callout>
    );
  }

  const { rows, total } = result;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Build query string preserving current filters/sort for pagination links.
  const current = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) {
    const val = str(v);
    if (val) current.set(k, val);
  }
  const pageHref = (p: number) => {
    const c = new URLSearchParams(current);
    c.set("page", String(p));
    return `/cars?${c.toString()}`;
  };

  return (
    <>
      <Title className="text-tremor-content-strong">Autos</Title>
      <Text>
        {formatInt(total)} registros en <code>public.cars</code>
        {total !== rows.length && ` · mostrando ${formatInt(rows.length)}`}
      </Text>

      <Card className="mt-6">
        <CarsFilters options={options} />
      </Card>

      <Card className="mt-6 overflow-hidden p-0">
        <div className="overflow-x-auto">
          <Table className="min-w-full">
            <TableHead>
              <TableRow>
                <SortHeader label="ID" field="id_car" sort={sort} order={order} current={current} />
                <SortHeader label="Marca" field="make" sort={sort} order={order} current={current} />
                <SortHeader label="Modelo" field="model" sort={sort} order={order} current={current} />
                <TableHeaderCell>Versión</TableHeaderCell>
                <SortHeader label="Año" field="year" sort={sort} order={order} current={current} />
                <SortHeader label="Precio" field="price" sort={sort} order={order} current={current} />
                <SortHeader label="Km" field="mileage" sort={sort} order={order} current={current} />
                <TableHeaderCell>Combustible</TableHeaderCell>
                <TableHeaderCell>Transmisión</TableHeaderCell>
                <TableHeaderCell>Carrocería</TableHeaderCell>
                <TableHeaderCell>Color</TableHeaderCell>
                <TableHeaderCell>Ubicación</TableHeaderCell>
                <SortHeader label="Agregado" field="created_at" sort={sort} order={order} current={current} />
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={13} className="text-center text-tremor-content">
                    Sin resultados con estos filtros.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((car) => (
                  <TableRow key={String(car.id_car)}>
                    <TableCell className="font-mono text-xs">{String(car.id_car ?? "—")}</TableCell>
                    <TableCell className="font-medium capitalize">
                      {String(car.make ?? "—")}
                    </TableCell>
                    <TableCell className="capitalize">{String(car.model ?? "—")}</TableCell>
                    <TableCell>{String(car.trim ?? "—")}</TableCell>
                    <TableCell>{car.year ? String(car.year) : "—"}</TableCell>
                    <TableCell className="font-medium">{formatMXN(car.price as number | null)}</TableCell>
                    <TableCell>{formatKm(car.mileage as number | null)}</TableCell>
                    <TableCell>{String(car.fuel_type ?? "—")}</TableCell>
                    <TableCell>{String(car.transmission ?? "—")}</TableCell>
                    <TableCell>{String(car.body_type ?? "—")}</TableCell>
                    <TableCell>{String(car.color ?? "—")}</TableCell>
                    <TableCell>{String(car.location ?? "—")}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs">
                      {formatDateTime(car.created_at as string | null)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {totalPages > 1 && (
        <Flex className="mt-4" justifyContent="between" alignItems="center">
          <Text>
            Página {page} de {totalPages}
          </Text>
          <div className="flex gap-2">
            <PagLink href={page > 1 ? pageHref(page - 1) : null} label="Anterior" />
            <PagLink href={page < totalPages ? pageHref(page + 1) : null} label="Siguiente" />
          </div>
        </Flex>
      )}

      <div className="mt-4">
        <Badge color="slate">public.cars · solo lectura</Badge>
      </div>
    </>
  );
}

function PagLink({ href, label }: { href: string | null; label: string }) {
  const cls =
    "inline-flex items-center rounded-tremor-small border px-3 py-1.5 text-sm font-medium transition-colors";
  if (!href) {
    return (
      <span className={`${cls} border-tremor-border text-tremor-content-subtle opacity-50`}>
        {label}
      </span>
    );
  }
  return (
    <Link
      href={href}
      className={`${cls} border-tremor-border text-tremor-content-strong hover:bg-tremor-background-muted`}
    >
      {label}
    </Link>
  );
}

function SortHeader({
  label,
  field,
  sort,
  order,
  current,
}: {
  label: string;
  field: string;
  sort: string | null;
  order: string;
  current: URLSearchParams;
}) {
  const active = sort === field;
  const nextOrder = active && order === "asc" ? "desc" : "asc";
  const c = new URLSearchParams(current);
  c.set("sort", field);
  c.set("order", nextOrder);
  c.set("page", "1");
  const arrow = active ? (order === "asc" ? " ↑" : " ↓") : "";
  return (
    <TableHeaderCell>
      <Link href={`/cars?${c.toString()}`} className="hover:text-tremor-brand-emphasis">
        {label}
        {arrow}
      </Link>
    </TableHeaderCell>
  );
}
