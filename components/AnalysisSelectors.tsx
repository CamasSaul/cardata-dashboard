"use client";

import { useRouter, usePathname } from "next/navigation";
import { Select, SelectItem, Grid, Text } from "@/components/ui";

const ANY = "__any__";

export default function AnalysisSelectors({
  makes,
  models,
  make,
  model,
}: {
  makes: string[];
  models: string[];
  make: string | null;
  model: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();

  function go(nextMake: string | null, nextModel: string | null) {
    const params = new URLSearchParams();
    if (nextMake) params.set("make", nextMake);
    if (nextMake && nextModel) params.set("model", nextModel);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <Grid numItemsSm={1} numItemsLg={2} className="gap-4">
      <div>
        <Text className="mb-1 text-xs">Marca</Text>
        <Select
          value={make ?? ANY}
          onValueChange={(v) => go(v === ANY ? null : v, null)}
          placeholder="Elige una marca…"
        >
          <SelectItem value={ANY}>— Elige una marca —</SelectItem>
          {makes.map((m) => (
            <SelectItem key={m} value={m} className="capitalize">
              {m}
            </SelectItem>
          ))}
        </Select>
      </div>
      <div>
        <Text className="mb-1 text-xs">Modelo (opcional)</Text>
        <Select
          value={model ?? ANY}
          onValueChange={(v) => go(make, v === ANY ? null : v)}
          placeholder="Todos los modelos"
          disabled={!make || models.length === 0}
        >
          <SelectItem value={ANY}>— Todos los modelos —</SelectItem>
          {models.map((m) => (
            <SelectItem key={m} value={m}>
              {m}
            </SelectItem>
          ))}
        </Select>
      </div>
    </Grid>
  );
}
