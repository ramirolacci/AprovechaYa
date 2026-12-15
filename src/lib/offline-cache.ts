import type { BankPromo, NearbyOffer, NearbyStore } from "@/types/database";

const OFFLINE_CACHE_KEY = "aprovechaya_offline_cache_v1";

export interface OfflineAreaSnapshot {
  locationLabel: string;
  lat: number;
  lng: number;
  offers: NearbyOffer[];
  stores: NearbyStore[];
  bankPromos: BankPromo[];
  savedAt: number;
}

export function saveOfflineSnapshot(snapshot: OfflineAreaSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignorar si excede cuota o está bloqueado
  }
}

export function loadOfflineSnapshot(): OfflineAreaSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(OFFLINE_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OfflineAreaSnapshot;
  } catch {
    return null;
  }
}

export function formatMinutesAgo(timestamp: number): string {
  const diffMin = Math.max(1, Math.round((Date.now() - timestamp) / 60000));
  if (diffMin < 60) return `hace ${diffMin} min`;
  const diffHours = Math.round(diffMin / 60);
  return `hace ${diffHours} h`;
}
