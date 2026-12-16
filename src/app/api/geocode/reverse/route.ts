import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

interface NominatimReverseResponse {
  address?: {
    suburb?: string;
    neighbourhood?: string;
    city_district?: string;
    town?: string;
    city?: string;
    village?: string;
    municipality?: string;
    state?: string;
  };
}

export async function GET(request: NextRequest) {
  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = querySchema.safeParse(params);

  if (!parsed.success) {
    return NextResponse.json({ error: "Coordenadas inválidas" }, { status: 400 });
  }

  const { lat, lng } = parsed.data;

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "AprovechaYa-PWA/1.0",
        "Accept-Language": "es-AR,es",
      },
    });

    if (!res.ok) {
      return NextResponse.json({ label: "Mi ubicación" });
    }

    const data = (await res.json()) as NominatimReverseResponse;
    const addr = data.address ?? {};

    const barrio = addr.neighbourhood || addr.suburb || addr.city_district;
    const ciudad = addr.city || addr.town || addr.village || addr.municipality;
    const provincia = addr.state;

    const parts = [barrio, ciudad].filter(
      (v, i, arr): v is string => Boolean(v) && arr.indexOf(v) === i
    );

    const label =
      parts.length > 0
        ? parts.slice(0, 2).join(", ")
        : provincia || "Mi ubicación";

    return NextResponse.json({ label });
  } catch {
    return NextResponse.json({ label: "Mi ubicación" });
  }
}
