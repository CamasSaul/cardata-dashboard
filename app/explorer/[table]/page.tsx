import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Card,
  Title,
  Text,
  Badge,
  Callout,
  Table,
  TableHead,
  TableRow,
  TableHeaderCell,
  TableBody,
  TableCell,
  Flex,
} from "@/components/ui";
import { RiArrowLeftLine } from "@remixicon/react";
import { isDbConfigured } from "@/lib/db";
import { getTableRows } from "@/lib/schema";
import { formatCell, formatInt } from "@/lib/format";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const PAGE_SIZE = 100;

export default async function TableDetailPage({
  params,
  searchParams,
}: {
  params: { table: string };
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  if (!isDbConfigured()) {
    return (
      <Callout title="Base de datos no configurada" color="rose">
        Define DATABASE_URL o las variables NEON_*.
      </Callout>
    );
  }

  const table = decodeURIComponent(params.table);
  const schema = (typeof searchParams.schema === "string" ? searchParams.schema : "public") || "public";
  const page = Math.max(1, Number(typeof searchParams.page === "string" ? searchParams.page : "1") || 1);
  const sort = typeof searchParams.sort === "string" ? searchParams.sort : null;
  const order = searchParams.order === "desc" ? "desc" : "asc";
  const search = typeof searchParams.q === "string" ? searchParams.q : null;

  let result;
  try {
    result = await getTableRows(table, {
      schema,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
      sort,
      order,
      search,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.startsWith("Tabla no encontrada")) notFound();
    return (
      <Callout title="No se pudo leer la tabla" color="rose">
        {msg}
      </Callout>
    );
  }

  const { table: info, rows, total } = result;
  const columns = info.columns.map((c) => c.name);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const base = new URLSearchParams();
  base.set("schema", schema);
  if (sort) base.set("sort", sort);
  base.set("order", order);
  if (search) base.set("q", search);
  const pageHref = (p: number) => {
    const c = new URLSearchParams(base);
    c.set("page", String(p));
    return `/explorer/${encodeURIComponent(table)}?${c.toString()}`;
  };

  return (
    <>
      <Link
        href="/explorer"
        className="inline-flex items-center gap-1 text-sm text-tremor-content hover:text-tremor-brand-emphasis"
      >
        <RiArrowLeftLine className="h-4 w-4" /> Explorador
      </Link>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <Title className="text-tremor-content-strong">
          <code>
            {info.schema}.{info.name}
          </code>
        </Title>
        <Badge color="blue">{formatInt(total)} filas</Badge>
      </div>

      {/* Filter + sort via simple GET form (no client JS needed) */}
      <Card className="mt-4">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="schema" value={schema} />
          <div className="flex-1">
            <label className="text-xs text-tremor-content">Buscar en cualquier columna</label>
            <input
              name="q"
              defaultValue={search ?? ""}
              placeholder="texto…"
              className="mt-1 block w-full rounded-tremor-small border-tremor-border text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-tremor-small bg-tremor-brand px-4 py-2 text-sm font-medium text-tremor-brand-inverted hover:opacity-90"
          >
            Filtrar
          </button>
          <Link
            href={`/explorer/${encodeURIComponent(table)}?schema=${encodeURIComponent(schema)}`}
            className="rounded-tremor-small border border-tremor-border px-4 py-2 text-sm font-medium hover:bg-tremor-background-muted"
          >
            Limpiar
          </Link>
        </form>
        <Text className="mt-2 text-xs">
          {info.columns.length} columnas · página {page} de {totalPages}
          {sort ? ` · ordenado por ${sort} ${order}` : ""}
        </Text>
      </Card>

      <Card className="mt-4 overflow-hidden p-0">
        <div className="overflow-x-auto">
          <Table className="min-w-full">
            <TableHead>
              <TableRow>
                {columns.map((c) => {
                  const active = sort === c;
                  const nextOrder = active && order === "asc" ? "desc" : "asc";
                  const u = new URLSearchParams(base);
                  u.set("sort", c);
                  u.set("order", nextOrder);
                  u.set("page", "1");
                  return (
                    <TableHeaderCell key={c} className="whitespace-nowrap">
                      <Link
                        href={`/explorer/${encodeURIComponent(table)}?${u.toString()}`}
                        className="hover:text-tremor-brand-emphasis"
                      >
                        {c}
                        {active ? (order === "asc" ? " ↑" : " ↓") : ""}
                      </Link>
                    </TableHeaderCell>
                  );
                })}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={Math.max(1, columns.length)} className="text-center">
                    Sin filas.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row, i) => (
                  <TableRow key={i}>
                    {columns.map((c) => (
                      <TableCell key={c} className="whitespace-nowrap font-mono text-xs">
                        {formatCell(row[c])}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {totalPages > 1 && (
        <Flex className="mt-4" justifyContent="between" alignItems="center">
          <Text>Página {page} de {totalPages}</Text>
          <div className="flex gap-2">
            <PagLink href={page > 1 ? pageHref(page - 1) : null} label="Anterior" />
            <PagLink href={page < totalPages ? pageHref(page + 1) : null} label="Siguiente" />
          </div>
        </Flex>
      )}
    </>
  );
}

function PagLink({ href, label }: { href: string | null; label: string }) {
  const cls =
    "inline-flex items-center rounded-tremor-small border px-3 py-1.5 text-sm font-medium transition-colors";
  if (!href) {
    return <span className={`${cls} border-tremor-border text-tremor-content-subtle opacity-50`}>{label}</span>;
  }
  return (
    <Link href={href} className={`${cls} border-tremor-border hover:bg-tremor-background-muted`}>
      {label}
    </Link>
  );
}
