import Link from "next/link";
import {
  Card,
  Title,
  Text,
  Grid,
  Badge,
  Callout,
  Table,
  TableHead,
  TableRow,
  TableHeaderCell,
  TableBody,
  TableCell,
} from "@/components/ui";
import { RiTableLine } from "@remixicon/react";
import { isDbConfigured } from "@/lib/db";
import { listTables } from "@/lib/schema";
import { formatInt } from "@/lib/format";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ExplorerPage() {
  if (!isDbConfigured()) {
    return (
      <Callout title="Base de datos no configurada" color="rose">
        Define DATABASE_URL o las variables NEON_*.
      </Callout>
    );
  }

  let tables;
  try {
    tables = await listTables();
  } catch (err) {
    return (
      <Callout title="No se pudo conectar a la base de datos" color="rose">
        {err instanceof Error ? err.message : String(err)}
      </Callout>
    );
  }

  return (
    <>
      <Title className="text-tremor-content-strong">Explorador de la base de datos</Title>
      <Text>
        Todas las tablas del esquema, descubiertas en vivo desde{" "}
        <code>information_schema</code>. Cada una se puede ver completa.
      </Text>

      <Grid numItemsSm={1} numItemsLg={2} className="mt-6 gap-4">
        {tables.map((t) => (
          <Card key={`${t.schema}.${t.name}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RiTableLine className="h-5 w-5 text-tremor-brand" />
                <Title className="text-base">
                  <code>
                    {t.schema}.{t.name}
                  </code>
                </Title>
              </div>
              <Badge color="blue">{formatInt(t.rowCount)} filas</Badge>
            </div>
            <Text className="mt-2">{t.columns.length} columnas</Text>
            <div className="mt-3 flex flex-wrap gap-1">
              {t.columns.map((c) => (
                <Badge key={c.name} color="slate" size="xs">
                  {c.name}: {c.dataType}
                </Badge>
              ))}
            </div>
            <Link
              href={`/explorer/${encodeURIComponent(t.name)}?schema=${encodeURIComponent(t.schema)}`}
              className="mt-4 inline-block text-sm font-medium text-tremor-brand hover:text-tremor-brand-emphasis"
            >
              Ver todos los datos →
            </Link>
          </Card>
        ))}
      </Grid>

      {tables.length === 0 && (
        <Card className="mt-6">
          <Text>No hay tablas en la base de datos.</Text>
        </Card>
      )}

      {/* Column dictionary for the whole DB */}
      <Card className="mt-6 overflow-hidden p-0">
        <div className="border-b border-tremor-border px-4 py-3">
          <Title className="text-base">Diccionario de columnas</Title>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Tabla</TableHeaderCell>
                <TableHeaderCell>Columna</TableHeaderCell>
                <TableHeaderCell>Tipo</TableHeaderCell>
                <TableHeaderCell>Nullable</TableHeaderCell>
                <TableHeaderCell>Default</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tables.flatMap((t) =>
                t.columns.map((c) => (
                  <TableRow key={`${t.schema}.${t.name}.${c.name}`}>
                    <TableCell>
                      <code>
                        {t.schema}.{t.name}
                      </code>
                    </TableCell>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell>{c.dataType}</TableCell>
                    <TableCell>{c.nullable ? "sí" : "no"}</TableCell>
                    <TableCell className="font-mono text-xs">{c.default ?? "—"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </>
  );
}
