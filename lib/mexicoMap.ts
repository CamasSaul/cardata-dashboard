import { MEXICAN_STATES, type MexicanState } from "./mexico";

export type StateDatum = { name: string; value: number };

// Sequential palette (light -> dark blue).
export const PALETTE = ["#eff6ff", "#dbeafe", "#bfdbfe", "#93c5fd", "#60a5fa", "#3b82f6", "#1d4ed8"];
export const NO_DATA = "#e5e7eb";

/** Normalize accents/case/punctuation for name matching. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

const CANON = new Map<string, MexicanState>();
for (const s of MEXICAN_STATES) CANON.set(norm(s), s);

// GeoJSON `properties.name` variants -> canonical Mexican state.
export const GEO_ALIAS: Record<string, MexicanState> = {
  coahuila_de_zaragoza: "Coahuila",
  distrito_federal: "Ciudad de México",
  michoacan_de_ocampo: "Michoacán",
  mexico: "Estado de México",
  veracruz_de_ignacio_de_la_llave: "Veracruz",
};

/** Map a GeoJSON state name to our canonical Mexican state, or null. */
export function canonicalForGeo(name: string | undefined): MexicanState | null {
  if (!name) return null;
  const key = norm(name);
  return CANON.get(key) ?? GEO_ALIAS[key] ?? null;
}

/** Map our data state name to canonical, or null. */
export function canonicalForData(name: string): MexicanState | null {
  const key = norm(name);
  return CANON.get(key) ?? GEO_ALIAS[key] ?? null;
}

export function buildByState(data: StateDatum[]): { byState: Map<MexicanState, number>; max: number } {
  const m = new Map<MexicanState, number>();
  for (const d of data) {
    const c = canonicalForData(d.name);
    if (c) m.set(c, (m.get(c) ?? 0) + d.value);
  }
  const max = Math.max(0, ...Array.from(m.values()));
  return { byState: m, max };
}

export function colorForValue(v: number | null | undefined, max: number): string {
  if (v === undefined || v === null || v <= 0 || max <= 0) return NO_DATA;
  const idx = Math.min(PALETTE.length - 1, Math.ceil((v / max) * (PALETTE.length - 1)));
  return PALETTE[Math.max(1, idx)];
}

export type MexicoChoroplethProps = {
  data: StateDatum[];
  valueLabel?: string;
  valueFormatter?: (v: number) => string;
  height?: number;
};
