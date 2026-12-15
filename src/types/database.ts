export type OfferCategory =
  | "lacteos"
  | "panificados"
  | "carnes"
  | "verduleria"
  | "almacen"
  | "bebidas"
  | "limpieza"
  | "perfumeria"
  | "otros";

export type PromoType =
  | "descuento_directo"
  | "2x1"
  | "3x2"
  | "2da_unidad"
  | "precio_cuidados"
  | "liquidacion";

export interface NearbyOffer {
  offer_id: string;
  title: string;
  brand: string | null;
  category: OfferCategory;
  promo_type: PromoType;
  regular_price_ars: number | null;
  offer_price_ars: number;
  effective_unit_price_ars: number;
  unit_label: string;
  upvotes: number;
  downvotes: number;
  expires_at: string;
  created_at: string;
  store_id: string;
  store_name: string;
  store_chain: string | null;
  store_address: string | null;
  store_lat: number;
  store_lng: number;
  distance_meters: number;
}

export interface NearbyStore {
  id: string;
  osm_id: string | null;
  name: string;
  chain: string | null;
  address: string | null;
  city: string | null;
  province: string | null;
  lat: number;
  lng: number;
  distance_meters: number;
}

export interface BankPromo {
  id: string;
  wallet_name: string;
  chain: string | null;
  discount_percent: number;
  max_cap_ars: number | null;
  valid_days: number[];
  description: string;
}
