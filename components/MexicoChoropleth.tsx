"use client";

import { useMemo, useState } from "react";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";
import { MEXICAN_STATES, type MexicanState } from "@/lib/mexico";

export type StateDatum = { name: string; value: number };

const GEO_URL = "/mexico-states.geojson";

// Sequential palette (light -> dark blue). Index 0 = sin datos handled separately.
const PALETTE = ["#eff6ff", "#dbeafe", "#bfdbfe", "#93c5fd", "#60a5fa", "#3b82f6", "#1d4ed8"];
const NO_DATA = "#e5e7eb"; // gray

// Normalize accents/case/punctuation for name matching.
function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

// canonical state name -> canonical
const CANON = new Map<string, MexicanState>();
for (const s of MEXICAN_STATES) CANON.set(norm(s), s);

// GeoJSON `properties.name` variants -> canonical Mexican state.
const GEO_ALIAS: Record<string, MexicanState> = {
  coahuila_de_zaragoza: "Coahuila",
  distrito_federal: "Ciudad de México",
  michoacan_de_ocampo: "Michoacán",
  mexico: "Estado de México",
  veracruz_de_ignacio_de_la_llave: "Veracruz",
};

/** Map a GeoJSON state name to our canonical Mexican state, or null. */
function canonicalForGeo(name: string | undefined): MexicanState | null {
  if (!name) return null;
  const key = norm(name);
  return CANON.get(key) ?? GEO_ALIAS[key] ?? null;
}

/** Map our data state name (canonical already, but normalize) to canonical. */
function canonicalForData(name: string): MexicanState | null {
  const key = norm(name);
  return CANON.get(key) ?? GEO_ALIAS[key] ?? null;
}

export default function MexicoChoropleth({
  data,
  valueLabel = "autos",
  valueFormatter = (v: number) => v.toLocaleString("es-MX"),
  height = 420,
}: {
  data: StateDatum[];
  valueLabel?: string;
  valueFormatter?: (v: number) => string;
  height?: number;
}) {
  const [hover, setHover] = useState<{ name: string; value: number | null } | null>(null);

  const { byState, max } = useMemo(() => {
    const m = new Map<MexicanState, number>();
    for (const d of data) {
      const c = canonicalForData(d.name);
      if (c) m.set(c, (m.get(c) ?? 0) + d.value);
    }
    const max = Math.max(0, ...Array.from(m.values()));
    return { byState: m, max };
  }, [data]);

  function colorFor(state: MexicanState | null): string {
    if (!state) return NO_DATA;
    const v = byState.get(state);
    if (v === undefined || v <= 0 || max <= 0) return NO_DATA;
    const idx = Math.min(PALETTE.length - 1, Math.ceil((v / max) * (PALETTE.length - 1)));
    // keep zero-data lightest visible separate from gray no-data; start at 1
    const safeIdx = v > 0 ? Math.max(1, idx) : 0;
    return PALETTE[safeIdx];
  }

  return (
    <div className="mt-4">
      <div className="relative">
        <ComposableMap
          projection="geoMercator"
          projectionConfig={{ scale: 1000, center: [-102, 24.5] }}
          width={800}
          height={height}
          style={{ width: "100%", height: "auto" }}
          aria-label="Mapa coroplético de México por estado"
        >
          <Geographies geography={GEO_URL}>
            {({ geographies }) =>
              geographies.map((geo) => {
                const gname = (geo.properties as { name?: string })?.name;
                const canonical = canonicalForGeo(gname);
                const value = canonical ? byState.get(canonical) ?? null : null;
                const fill = colorFor(canonical);
                const displayName = canonical ?? gname ?? "?";
                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill={fill}
                    stroke="#ffffff"
                    strokeWidth={0.5}
                    onMouseEnter={() => setHover({ name: displayName, value })}
                    onMouseLeave={() => setHover(null)}
                    style={{ outline: "none", cursor: "pointer" }}
                  >
                    <title>{`${displayName}: ${value === null ? "sin datos" : valueFormatter(value)} ${valueLabel}`}</title>
                  </Geography>
                );
              })
            }
          </Geographies>
        </ComposableMap>

        {hover && (
          <div className="pointer-events-none absolute left-2 top-2 rounded-tremor-small border border-tremor-border bg-white px-2 py-1 text-xs shadow-tremor-dropdown">
            <span className="font-medium">{hover.name}</span>:{" "}
            {hover.value === null ? "sin datos" : `${valueFormatter(hover.value)} ${valueLabel}`}
          </div>
        )}
      </div>

      {/* Leyenda de colores */}
      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-tremor-content">
        <span className="font-medium">{valueLabel}:</span>
        <div className="flex items-center gap-1">
          <span style={{ background: PALETTE[1] }} className="inline-block h-3 w-5 rounded" />
          <span>menos</span>
          <span className="mx-1 inline-block h-3 w-16 rounded" style={{ background: `linear-gradient(90deg, ${PALETTE.join(",")})` }} />
          <span>más (máx {valueFormatter(max)})</span>
        </div>
        <span className="flex items-center gap-1">
          <span style={{ background: NO_DATA }} className="inline-block h-3 w-5 rounded" />
          sin datos
        </span>
      </div>
    </div>
  );
}
