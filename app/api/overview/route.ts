import { NextResponse } from "next/server";
import {
  getCarKpis,
  getTopMakes,
  getPriceByMake,
  getListingsByYear,
  getFuelTypeBreakdown,
  getTransmissionBreakdown,
  getBodyTypeBreakdown,
  getLocationBreakdown,
  getListingsOverTime,
  getPriceHistogram,
} from "@/lib/cars";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Aggregated analytics for the `cars` table. */
export async function GET() {
  try {
    const [
      kpis,
      topMakes,
      priceByMake,
      listingsByYear,
      fuelType,
      transmission,
      bodyType,
      locations,
      overTime,
      priceHistogram,
    ] = await Promise.all([
      getCarKpis(),
      getTopMakes(10),
      getPriceByMake(10),
      getListingsByYear(),
      getFuelTypeBreakdown(),
      getTransmissionBreakdown(),
      getBodyTypeBreakdown(),
      getLocationBreakdown(10),
      getListingsOverTime(),
      getPriceHistogram(8),
    ]);

    return NextResponse.json({
      ok: true,
      kpis,
      topMakes,
      priceByMake,
      listingsByYear,
      fuelType,
      transmission,
      bodyType,
      locations,
      overTime,
      priceHistogram,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
