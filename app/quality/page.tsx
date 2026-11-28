import {
  Card,
  Title,
  Text,
  Grid,
  Metric,
  Callout,
  Table,
  TableHead,
  TableRow,
  TableHeaderCell,
  TableBody,
  TableCell,
  ProgressBar,
} from "@/components/ui";
import { isDbConfigured } from "@/lib/db";
import { listTables, getTableQuality } from "@/lib/schema";
import { formatInt, formatPercent } from "@/lib/format";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function QualityPage() {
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

  // Per-table completeness = non-null cells / total cells.
  const perTable = await Promise.all(
    tables.map(async (t) => {
      const { quality } = await getTableQuality(t.name, t.schema);
      const totalCells = quality.reduce((a, c) => a + c.total, 0);
      const nonNull = quality.reduce((a, c) => a + c.nonNull, 0);
      return {
        table: `${t.schema}.${t.name}`,
        rows: t.rowCount,
        columns: t.columns.length,
        completeness: totalCells > 0 ? (nonNull / totalCells) * 100 : 100,
      };
    })
  );

  const totalRows = tables.reduce((a, t) => a + t.rowCount, 0);
  const totalColumns = tables.reduce((a, t) => a + t.columns.length, 0);

  // Detailed per-column quality for every table.
  const detailed = await Promise.all(
    tables.map((t) => getTableQuality(t.name, t.schema))
  );

  return (
    <>
      <Title className="text-tremor-content-strong">Calidad de datos</Title>
      <Text>Completitud y cardinalidad de toda la base de datos, en vivo.</Text>

      <Grid numItemsSm={2} numItemsLg={4} className="mt-6 gap-4">
        <Card>
          <Text>Tablas</Text>
          <Metric>{formatInt(tables.length)}</Metric>
        </Card>
        <Card>
          <Text>Filas totales</Text>
          <Metric>{formatInt(totalRows)}</Metric>
        </Card>
        <Card>
          <Text>Columnas totales</Text>
          <Metric>{formatInt(totalColumns)}</Metric>
        </Card>
        <Card>
          <Text>Completitud global</Text>
          <Metric>
            {formatPercent(
              perTable.reduce((a, t) => a + t.completeness, 0) / Math.max(1, perTable.length)
            )}
          </Metric>
        </Card>
      </Grid>

      <Card className="mt-6">
        <Title>Completitud por tabla</Title>
        <Text>Celdas no nulas / total de celdas</Text>
        <div className="mt-4 space-y-4">
          {perTable.map((t) => (
            <div key={t.table}>
              <div className="flex justify-between text-sm">
                <span className="font-medium">
                  <code>{t.table}</code>
                </span>
                <span className="text-tremor-content">{formatPercent(t.completeness)}</span>
              </div>
              <ProgressBar
                value={t.completeness}
                color={t.completeness >= 70 ? "emerald" : t.completeness >= 30 ? "amber" : "rose"}
                className="mt-1"
              />
            </div>
          ))}
        </div>
      </Card>

      {detailed.map(({ table, quality }) => (
        <Card key={`${table.schema}.${table.name}`} className="mt-6 overflow-hidden p-0">
          <div className="border-b border-tremor-border px-4 py-3">
            <Title className="text-base">
              <code>
                {table.schema}.{table.name}
              </code>
            </Title>
            <Text className="text-xs">{formatInt(table.rowCount)} filas</Text>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Columna</TableHeaderCell>
                  <TableHeaderCell>Tipo</TableHeaderCell>
                  <TableHeaderCell className="text-right">No nulos</TableHeaderCell>
                  <TableHeaderCell className="text-right">Nulos</TableHeaderCell>
                  <TableHeaderCell className="text-right">% nulos</TableHeaderCell>
                  <TableHeaderCell className="text-right">Distintos</TableHeaderCell>
                  <TableHeaderCell>Completitud</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {quality.map((c) => (
                  <TableRow key={c.column}>
                    <TableCell className="font-medium">{c.column}</TableCell>
                    <TableCell>{c.dataType}</TableCell>
                    <TableCell className="text-right">{formatInt(c.nonNull)}</TableCell>
                    <TableCell className="text-right">{formatInt(c.nulls)}</TableCell>
                    <TableCell className="text-right">{formatPercent(c.nullPct)}</TableCell>
                    <TableCell className="text-right">{formatInt(c.distinct)}</TableCell>
                    <TableCell className="w-40">
                      <ProgressBar
                        value={100 - c.nullPct}
                        color={c.nullPct <= 30 ? "emerald" : c.nullPct <= 70 ? "amber" : "rose"}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      ))}
    </>
  );
}
