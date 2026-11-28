"use client";

import dynamic from "next/dynamic";
import type { MexicoChoroplethProps } from "@/lib/mexicoMap";

// Leaflet accesses `window`; load the map client-only (no SSR) to avoid
// hydration issues. We're inside a client component, so ssr:false is allowed.
const MexicoChoroplethLeaflet = dynamic(() => import("./MexicoChoroplethLeaflet"), {
  ssr: false,
  loading: () => (
    <div className="mt-4 flex items-center justify-center rounded-tremor-default border border-tremor-border text-sm text-tremor-content" style={{ height: 420 }}>
      Cargando mapa…
    </div>
  ),
});

export default function MexicoChoropleth(props: MexicoChoroplethProps) {
  return <MexicoChoroplethLeaflet {...props} />;
}
