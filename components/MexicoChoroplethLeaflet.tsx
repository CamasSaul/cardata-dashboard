"use client";

import { useEffect, useMemo, useState } from "react";
import { MapContainer, GeoJSON } from "react-leaflet";
import type { Layer, Path } from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  buildByState,
  canonicalForGeo,
  colorForValue,
  NO_DATA,
  PALETTE,
  type MexicoChoroplethProps,
} from "@/lib/mexicoMap";
import type { MexicanState } from "@/lib/mexico";

const GEO_URL = "/mexico-states.geojson";

type GeoFeature = { properties?: { name?: string }; [k: string]: unknown };

export default function MexicoChoroplethLeaflet({
  data,
  valueLabel = "autos",
  valueFormatter = (v: number) => v.toLocaleString("es-MX"),
  height = 420,
}: MexicoChoroplethProps) {
  const [geo, setGeo] = useState<{ type: string; features: GeoFeature[] } | null>(null);
  const [geoError, setGeoError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(GEO_URL)
      .then((r) => {
        if (!r.ok) throw new Error("geojson " + r.status);
        return r.json();
      })
      .then((d) => {
        if (!cancelled) setGeo(d);
      })
      .catch(() => {
        if (!cancelled) setGeoError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const { byState, max } = useMemo(() => buildByState(data), [data]);
  // remount GeoJSON when data changes
  const geoKey = useMemo(() => JSON.stringify(data), [data]);

  function styleFn(feature?: GeoFeature) {
    const gname = feature?.properties?.name;
    const canonical = canonicalForGeo(gname);
    const value = canonical ? byState.get(canonical as MexicanState) ?? null : null;
    return {
      fillColor: colorForValue(value, max),
      weight: 1,
      color: "#ffffff",
      fillOpacity: value === null ? 0.5 : 0.85,
    };
  }

  function onEachFeature(feature: GeoFeature, layer: Layer) {
    const gname = feature?.properties?.name;
    const canonical = canonicalForGeo(gname);
    const value = canonical ? byState.get(canonical as MexicanState) ?? null : null;
    const displayName = canonical ?? gname ?? "?";
    const label = `${displayName}: ${value === null ? "sin datos" : valueFormatter(value) + " " + valueLabel}`;
    layer.bindTooltip(label, { sticky: true });
    layer.on({
      mouseover: () => (layer as Path).setStyle({ weight: 2, color: "#1d4ed8", fillOpacity: 0.95 }),
      mouseout: () => (layer as Path).setStyle(styleFn(feature) as never),
    });
  }

  if (geoError) {
    return (
      <div className="mt-4 rounded-tremor-default border border-tremor-border p-4 text-sm text-tremor-content">
        No se pudo cargar el mapa de México.
      </div>
    );
  }
  if (!geo) {
    return (
      <div className="mt-4 flex items-center justify-center rounded-tremor-default border border-tremor-border text-sm text-tremor-content" style={{ height }}>
        Cargando mapa…
      </div>
    );
  }

  return (
    <div className="mt-4">
      <MapContainer
        center={[24, -102]}
        zoom={5}
        scrollWheelZoom={false}
        attributionControl={false}
        style={{ height, width: "100%", borderRadius: "0.5rem" }}
        aria-label="Mapa coroplético de México por estado"
      >
        <GeoJSON
          key={geoKey}
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          data={geo as any}
          style={styleFn as never}
          onEachFeature={onEachFeature as never}
        />
      </MapContainer>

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
