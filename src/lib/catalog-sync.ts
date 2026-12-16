import type { SupabaseClient } from "@supabase/supabase-js";
import type { OfferCategory } from "@/types/database";

interface VtexProduct {
  productName?: string;
  brand?: string;
  items?: Array<{
    measurementUnit?: string;
    unitMultiplier?: number;
    sellers?: Array<{
      commertialOffer?: {
        Price?: number;
        ListPrice?: number;
        IsAvailable?: boolean;
      };
    }>;
  }>;
}

interface CatalogChainConfig {
  chain: string;
  baseUrl: string;
}

const CATALOG_CHAINS: CatalogChainConfig[] = [
  { chain: "Carrefour", baseUrl: "https://www.carrefour.com.ar" },
  { chain: "Día", baseUrl: "https://diaonline.supermercadosdia.com.ar" },
  { chain: "Jumbo", baseUrl: "https://www.jumbo.com.ar" },
  { chain: "Vea", baseUrl: "https://www.vea.com.ar" },
  { chain: "Disco", baseUrl: "https://www.disco.com.ar" },
];

const ESSENTIAL_QUERIES: Array<{ term: string; category: OfferCategory }> = [
  { term: "leche", category: "lacteos" },
  { term: "pan lactal", category: "panificados" },
  { term: "huevos", category: "carnes" },
  { term: "aceite", category: "almacen" },
  { term: "arroz", category: "almacen" },
  { term: "lavandina", category: "limpieza" },
];

export interface CatalogSyncSummary {
  insertedCount: number;
  chainsChecked: number;
  chainErrors: string[];
  skippedReason?: string;
}

async function fetchVtexOffers(
  baseUrl: string,
  term: string,
  category: OfferCategory
) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const url = `${baseUrl}/api/catalog_system/pub/products/search/?ft=${encodeURIComponent(
      term
    )}&_from=0&_to=7`;
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "AprovechaYa-CatalogSync/1.0",
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) return [];
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) return [];

    const products = (await res.json()) as VtexProduct[];
    const offers: Array<{
      title: string;
      brand: string | null;
      category: OfferCategory;
      offerPrice: number;
      regularPrice: number;
      unitLabel: string;
    }> = [];

    for (const prod of products) {
      const title = prod.productName?.trim();
      const item = prod.items?.[0];
      const commercial = item?.sellers?.[0]?.commertialOffer;
      const price = commercial?.Price ?? 0;
      const listPrice = commercial?.ListPrice ?? 0;

      // Solo guardamos ofertas reales (>= 10% de descuento y disponibles)
      if (
        !title ||
        title.length < 3 ||
        !commercial?.IsAvailable ||
        price <= 0 ||
        listPrice <= 0 ||
        price >= listPrice * 0.9
      ) {
        continue;
      }

      const unitLabel = item?.measurementUnit
        ? `${item.unitMultiplier ?? 1} ${item.measurementUnit}`.trim()
        : "unidad";

      offers.push({
        title: title.slice(0, 140),
        brand: prod.brand?.trim().slice(0, 80) ?? null,
        category,
        offerPrice: Number(price.toFixed(2)),
        regularPrice: Number(listPrice.toFixed(2)),
        unitLabel: unitLabel.slice(0, 30),
      });
    }

    return offers;
  } catch {
    clearTimeout(timeoutId);
    return [];
  }
}

export async function syncPublicCatalogs(
  supabaseAdmin: SupabaseClient
): Promise<CatalogSyncSummary> {
  const systemBotUserId = process.env.SYSTEM_BOT_USER_ID;
  if (!systemBotUserId) {
    return {
      insertedCount: 0,
      chainsChecked: 0,
      chainErrors: [],
      skippedReason: "SYSTEM_BOT_USER_ID no configurado",
    };
  }

  let insertedCount = 0;
  let chainsChecked = 0;
  const chainErrors: string[] = [];
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  for (const chainCfg of CATALOG_CHAINS) {
    // Buscamos sucursales registradas de esta cadena
    const { data: chainStores } = await supabaseAdmin
      .from("stores")
      .select("id")
      .ilike("chain", `%${chainCfg.chain}%`)
      .limit(15);

    if (!chainStores || chainStores.length === 0) continue;
    chainsChecked += 1;

    try {
      const discovered = [];
      for (const query of ESSENTIAL_QUERIES) {
        const items = await fetchVtexOffers(
          chainCfg.baseUrl,
          query.term,
          query.category
        );
        discovered.push(...items.slice(0, 3));
      }

      for (const item of discovered) {
        for (const store of chainStores) {
          // Evitamos duplicar si ya hay una oferta activa con el mismo título en la sucursal
          const { data: existing } = await supabaseAdmin
            .from("offers")
            .select("id")
            .eq("store_id", store.id)
            .eq("title", item.title)
            .eq("status", "active")
            .maybeSingle();

          if (existing?.id) continue;

          const { error: insertErr } = await supabaseAdmin.from("offers").insert({
            store_id: store.id,
            created_by: systemBotUserId,
            title: item.title,
            brand: item.brand,
            category: item.category,
            promo_type: "descuento_directo",
            regular_price_ars: item.regularPrice,
            offer_price_ars: item.offerPrice,
            unit_label: item.unitLabel,
            effective_unit_price_ars: item.offerPrice,
            expires_at: expiresAt,
          });

          if (!insertErr) insertedCount += 1;
        }
      }
    } catch {
      chainErrors.push(chainCfg.chain);
    }
  }

  return {
    insertedCount,
    chainsChecked,
    chainErrors,
  };
}
