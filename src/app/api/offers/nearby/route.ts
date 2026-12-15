import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().int().min(100).max(15000).default(2000),
  category: z
    .enum([
      "lacteos",
      "panificados",
      "carnes",
      "verduleria",
      "almacen",
      "bebidas",
      "limpieza",
      "perfumeria",
      "otros",
    ])
    .optional(),
});

export async function GET(request: NextRequest) {
  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = querySchema.safeParse(params);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parámetros de ubicación inválidos" },
      { status: 400 }
    );
  }

  const { lat, lng, radius, category } = parsed.data;

  try {
    const supabase = await createClient();

    const [{ data: offers, error: offersError }, { data: bankPromos, error: promosError }] =
      await Promise.all([
        supabase.rpc("get_nearby_offers", {
          user_lat: lat,
          user_lng: lng,
          radius_meters: radius,
          category_filter: category ?? null,
        }),
        supabase
          .from("bank_promos")
          .select("id, wallet_name, chain, discount_percent, max_cap_ars, valid_days, description")
          .eq("active", true),
      ]);

    if (offersError) {
      return NextResponse.json(
        { error: "No pudimos consultar las ofertas cercanas" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      offers: offers ?? [],
      bankPromos: promosError ? [] : (bankPromos ?? []),
    });
  } catch {
    return NextResponse.json(
      { error: "Error de conexión con la base de datos" },
      { status: 500 }
    );
  }
}
