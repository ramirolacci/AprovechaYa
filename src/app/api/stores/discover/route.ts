import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { haversineMeters } from "@/lib/pricing";
import type { NearbyStore } from "@/types/database";

const bodySchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radius: z.number().int().min(300).max(10000).default(2500),
});

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function inferChain(name: string, brand?: string): string | null {
  const text = `${name} ${brand ?? ""}`.toLowerCase();
  if (text.includes("carrefour")) return "Carrefour";
  if (text.includes("día") || text.includes("dia ") || text === "dia") return "Día";
  if (text.includes("coto")) return "Coto";
  if (text.includes("changomas") || text.includes("chango más")) return "ChangoMás";
  if (text.includes("jumbo")) return "Jumbo";
  if (text.includes("vea")) return "Vea";
  if (text.includes("disco")) return "Disco";
  if (text.includes("vital")) return "Vital";
  if (text.includes("makro")) return "Makro";
  return null;
}

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Coordenadas inválidas" }, { status: 400 });
  }

  const { lat, lng, radius } = parsed.data;

  try {
    const supabase = await createClient();
    const { data: cachedStores } = await supabase.rpc("get_nearby_stores", {
      user_lat: lat,
      user_lng: lng,
      radius_meters: radius,
    });

    const dbStores: NearbyStore[] = (cachedStores ?? []) as NearbyStore[];
    const seenOsmIds = new Set(
      dbStores.map((s) => s.osm_id).filter((id): id is string => Boolean(id))
    );

    // Si ya tenemos suficientes comercios cacheados en esta zona, respondemos directo
    if (dbStores.length >= 5) {
      return NextResponse.json({ stores: dbStores, source: "cache" });
    }

    // Auto-descubrimiento en OpenStreetMap para cualquier barrio/provincia del país
    const overpassQuery = `
      [out:json][timeout:6];
      (
        node["shop"~"supermarket|convenience|greengrocer|butcher"](around:${radius},${lat},${lng});
        way["shop"~"supermarket|convenience|greengrocer|butcher"](around:${radius},${lat},${lng});
      );
      out center 40;
    `;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6500);

    let osmStores: NearbyStore[] = [];
    try {
      const osmRes = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `data=${encodeURIComponent(overpassQuery)}`,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (osmRes.ok) {
        const osmJson = (await osmRes.json()) as { elements?: OverpassElement[] };
        const elements = osmJson.elements ?? [];

        osmStores = elements
          .map((el): NearbyStore | null => {
            const elLat = el.lat ?? el.center?.lat;
            const elLng = el.lon ?? el.center?.lon;
            const tags = el.tags ?? {};
            const name = tags.name || tags.brand || "Autoservicio de barrio";
            if (elLat === undefined || elLng === undefined) return null;

            const osmId = `${el.type}/${el.id}`;
            if (seenOsmIds.has(osmId)) return null;

            const street = tags["addr:street"];
            const number = tags["addr:housenumber"];
            const address = street ? (number ? `${street} ${number}` : street) : null;

            return {
              id: `osm-${osmId}`,
              osm_id: osmId,
              name,
              chain: inferChain(name, tags.brand),
              address,
              city: tags["addr:city"] ?? tags["addr:suburb"] ?? null,
              province: tags["addr:state"] ?? null,
              lat: elLat,
              lng: elLng,
              distance_meters: haversineMeters(lat, lng, elLat, elLng),
            };
          })
          .filter((item): item is NearbyStore => item !== null);
      }
    } catch {
      clearTimeout(timeoutId);
      // Si Overpass está lento o caído, devolvemos igual los comercios de Supabase
    }

    const merged = [...dbStores, ...osmStores].sort(
      (a, b) => a.distance_meters - b.distance_meters
    );

    return NextResponse.json({
      stores: merged.slice(0, 60),
      source: osmStores.length > 0 ? "cache+osm" : "cache",
    });
  } catch {
    return NextResponse.json(
      { error: "No pudimos descubrir comercios cercanos" },
      { status: 500 }
    );
  }
}
