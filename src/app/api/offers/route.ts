import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const storePayloadSchema = z.object({
  id: z.string().min(1),
  osm_id: z.string().nullable().optional(),
  name: z.string().trim().min(2).max(120),
  chain: z.string().trim().max(60).nullable().optional(),
  address: z.string().trim().max(160).nullable().optional(),
  city: z.string().trim().max(80).nullable().optional(),
  province: z.string().trim().max(80).nullable().optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

const createOfferSchema = z.object({
  store: storePayloadSchema,
  title: z.string().trim().min(3).max(140),
  brand: z.string().trim().max(80).nullable().optional(),
  category: z.enum([
    "lacteos",
    "panificados",
    "carnes",
    "verduleria",
    "almacen",
    "bebidas",
    "limpieza",
    "perfumeria",
    "otros",
  ]),
  promo_type: z.enum([
    "descuento_directo",
    "2x1",
    "3x2",
    "2da_unidad",
    "precio_cuidados",
    "liquidacion",
  ]),
  regular_price_ars: z.number().positive().max(10000000).nullable().optional(),
  offer_price_ars: z.number().positive().max(10000000),
  unit_label: z.string().trim().min(1).max(30).default("unidad"),
  image_path: z.string().trim().max(300).nullable().optional(),
});

function computeEffectiveUnitPrice(offerPrice: number, promoType: string): number {
  switch (promoType) {
    case "2x1":
      return Number((offerPrice / 2).toFixed(2));
    case "3x2":
      return Number(((offerPrice * 2) / 3).toFixed(2));
    case "2da_unidad":
      return Number((offerPrice * 0.75).toFixed(2));
    default:
      return Number(offerPrice.toFixed(2));
  }
}

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido" }, { status: 400 });
  }

  const parsed = createOfferSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos de la oferta inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Tenés que iniciar sesión para publicar una oferta" },
      { status: 401 }
    );
  }

  // Anti-spam / Rate limit: máximo 5 ofertas cada 10 minutos por usuario
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { count: recentCount } = await supabase
    .from("offers")
    .select("id", { count: "exact", head: true })
    .eq("created_by", user.id)
    .gte("created_at", tenMinutesAgo);

  if ((recentCount ?? 0) >= 5) {
    return NextResponse.json(
      { error: "Alcanzaste el límite temporal de publicaciones. Esperá unos minutos." },
      { status: 429 }
    );
  }

  const { store, ...offerData } = parsed.data;
  let resolvedStoreId = store.id;

  // Si el comercio proviene de OpenStreetMap (aún no guardado en Supabase), lo persistimos
  if (store.id.startsWith("osm-")) {
    const osmId = store.osm_id ?? store.id.replace(/^osm-/, "");
    const { data: existingStore } = await supabase
      .from("stores")
      .select("id")
      .eq("osm_id", osmId)
      .maybeSingle();

    if (existingStore?.id) {
      resolvedStoreId = existingStore.id;
    } else {
      const { data: insertedStore, error: storeInsertErr } = await supabase
        .from("stores")
        .insert({
          osm_id: osmId,
          name: store.name,
          chain: store.chain ?? null,
          address: store.address ?? null,
          city: store.city ?? null,
          province: store.province ?? null,
          lat: store.lat,
          lng: store.lng,
          location: `SRID=4326;POINT(${store.lng} ${store.lat})`,
        })
        .select("id")
        .single();

      if (storeInsertErr || !insertedStore) {
        return NextResponse.json(
          { error: "No pudimos registrar el comercio en la base de datos" },
          { status: 500 }
        );
      }
      resolvedStoreId = insertedStore.id;
    }
  }

  const effectiveUnitPrice = computeEffectiveUnitPrice(
    offerData.offer_price_ars,
    offerData.promo_type
  );

  const { data: createdOffer, error: offerInsertErr } = await supabase
    .from("offers")
    .insert({
      store_id: resolvedStoreId,
      created_by: user.id,
      title: offerData.title,
      brand: offerData.brand ?? null,
      category: offerData.category,
      promo_type: offerData.promo_type,
      regular_price_ars: offerData.regular_price_ars ?? null,
      offer_price_ars: offerData.offer_price_ars,
      unit_label: offerData.unit_label,
      effective_unit_price_ars: effectiveUnitPrice,
      image_path: offerData.image_path ?? null,
    })
    .select("id")
    .single();

  if (offerInsertErr || !createdOffer) {
    return NextResponse.json(
      { error: "No pudimos guardar la oferta" },
      { status: 500 }
    );
  }

  return NextResponse.json({ id: createdOffer.id }, { status: 201 });
}
