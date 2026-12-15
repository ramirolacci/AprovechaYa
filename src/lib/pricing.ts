import type { BankPromo } from "@/types/database";

export function formatArs(amount: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1).replace(".", ",")} km`;
}

export function promoTypeLabel(promoType: string): string {
  switch (promoType) {
    case "2x1":
      return "2x1";
    case "3x2":
      return "3x2";
    case "2da_unidad":
      return "2da unidad";
    case "precio_cuidados":
      return "Precio cuidado";
    case "liquidacion":
      return "Liquidación";
    default:
      return "Oferta";
  }
}

export function computeWalletPrice(
  basePrice: number,
  storeChain: string | null,
  promo: BankPromo | null
): { finalPrice: number; savings: number; appliesToday: boolean } | null {
  if (!promo) return null;

  // Si la promo es específica de una cadena, validar coincidencia
  if (promo.chain && storeChain) {
    const normalizedPromo = promo.chain.toLowerCase();
    const normalizedStore = storeChain.toLowerCase();
    if (!normalizedStore.includes(normalizedPromo)) {
      return null;
    }
  } else if (promo.chain && !storeChain) {
    return null;
  }

  const today = new Date().getDay(); // 0=Dom ... 6=Sáb
  const appliesToday = promo.valid_days.includes(today);

  const rawDiscount = (basePrice * promo.discount_percent) / 100;
  const cappedDiscount =
    promo.max_cap_ars !== null ? Math.min(rawDiscount, promo.max_cap_ars) : rawDiscount;

  return {
    finalPrice: Math.max(0, basePrice - cappedDiscount),
    savings: cappedDiscount,
    appliesToday,
  };
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
