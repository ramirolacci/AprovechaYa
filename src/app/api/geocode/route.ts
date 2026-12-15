import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const querySchema = z.object({
  q: z.string().trim().min(2).max(80),
});

interface NominatimResult {
  display_name: string;
  lat: string;
  lon: string;
}

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const parsed = querySchema.safeParse({ q });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Ingresá al menos 2 caracteres para buscar una localidad" },
      { status: 400 }
    );
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=ar&limit=5&q=${encodeURIComponent(
      parsed.data.q
    )}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "AprovechaYa-PWA/1.0",
        "Accept-Language": "es-AR,es",
      },
    });

    if (!res.ok) {
      return NextResponse.json({ results: [] });
    }

    const data = (await res.json()) as NominatimResult[];
    const results = data.map((item) => ({
      label: item.display_name,
      lat: Number(item.lat),
      lng: Number(item.lon),
    }));

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
