"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Camera,
  CheckCircle2,
  List,
  Map as MapIcon,
  MapPin,
  Search,
  ShoppingBag,
  Store,
  Wallet,
} from "lucide-react";
import type { BankPromo, NearbyOffer, NearbyStore, OfferCategory } from "@/types/database";
import {
  computeWalletPrice,
  formatArs,
  formatDistance,
  promoTypeLabel,
} from "@/lib/pricing";
import { LocationModal } from "./LocationModal";
import { ChanguitoView, type ShoppingItem } from "./ChanguitoView";

const StoreMap = dynamic(
  () => import("./StoreMap").then((mod) => mod.StoreMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[360px] rounded-2xl border border-[#DAD7CE] bg-[#FFFFFF] flex items-center justify-center text-xs text-[#435368]">
        Cargando mapa del barrio...
      </div>
    ),
  }
);

const CATEGORIES: { value: OfferCategory | "all"; label: string }[] = [
  { value: "all", label: "Todo" },
  { value: "lacteos", label: "Lácteos" },
  { value: "panificados", label: "Panificados" },
  { value: "carnes", label: "Carnes" },
  { value: "verduleria", label: "Verdulería" },
  { value: "almacen", label: "Almacén" },
  { value: "limpieza", label: "Limpieza" },
];

const RADII = [
  { value: 500, label: "500 m" },
  { value: 1500, label: "1,5 km" },
  { value: 3000, label: "3 km" },
  { value: 5000, label: "5 km" },
];

const STORAGE_KEY_CART = "aprovechaya_changuito_v1";

export function AprovechaYaApp() {
  // Ubicación por defecto inicial (Hurlingham) hasta que el usuario active GPS o elija su ciudad
  const [location, setLocation] = useState({
    lat: -34.5889,
    lng: -58.6369,
    label: "Hurlingham",
    isGps: false,
  });
  const [gpsLoading, setGpsLoading] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);

  const [radius, setRadius] = useState(1500);
  const [category, setCategory] = useState<OfferCategory | "all">("all");
  const [searchText, setSearchText] = useState("");
  const [selectedWallet, setSelectedWallet] = useState<string>("none");

  const [tab, setTab] = useState<"radar" | "changuito">("radar");
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [cazarInfoOpen, setCazarInfoOpen] = useState(false);

  const [offers, setOffers] = useState<NearbyOffer[]>([]);
  const [stores, setStores] = useState<NearbyStore[]>([]);
  const [bankPromos, setBankPromos] = useState<BankPromo[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [cartItems, setCartItems] = useState<ShoppingItem[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY_CART);
      return saved ? (JSON.parse(saved) as ShoppingItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_CART, JSON.stringify(cartItems));
    } catch {
      // Ignorar si el navegador bloquea storage
    }
  }, [cartItems]);

  const requestGps = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationModalOpen(true);
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: "Mi ubicación GPS",
          isGps: true,
        });
        setGpsLoading(false);
      },
      () => {
        setGpsLoading(false);
        setLocationModalOpen(true);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  // Intentar detectar ubicación automáticamente al abrir
  useEffect(() => {
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label: "Mi ubicación GPS",
            isGps: true,
          });
        },
        () => {
          // Si no da permiso, queda en ubicación inicial y puede elegir cualquiera
        },
        { timeout: 5000 }
      );
    }
  }, []);

  // Cargar ofertas + descubrir comercios cercanos en cualquier localidad del país
  useEffect(() => {
    let cancelled = false;
    async function loadAreaData() {
      setLoadingData(true);
      try {
        const catParam = category !== "all" ? `&category=${category}` : "";
        const [offersRes, storesRes] = await Promise.all([
          fetch(
            `/api/offers/nearby?lat=${location.lat}&lng=${location.lng}&radius=${radius}${catParam}`
          ),
          fetch("/api/stores/discover", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              lat: location.lat,
              lng: location.lng,
              radius,
            }),
          }),
        ]);

        if (!cancelled && offersRes.ok) {
          const data = (await offersRes.json()) as {
            offers: NearbyOffer[];
            bankPromos: BankPromo[];
          };
          setOffers(data.offers ?? []);
          setBankPromos(data.bankPromos ?? []);
        }

        if (!cancelled && storesRes.ok) {
          const data = (await storesRes.json()) as { stores: NearbyStore[] };
          setStores(data.stores ?? []);
        }
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    }

    loadAreaData();
    return () => {
      cancelled = true;
    };
  }, [location.lat, location.lng, radius, category]);

  const walletOptions = useMemo(() => {
    const names = Array.from(new Set(bankPromos.map((p) => p.wallet_name)));
    return names;
  }, [bankPromos]);

  const filteredOffers = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return offers;
    return offers.filter(
      (o) =>
        o.title.toLowerCase().includes(q) ||
        (o.brand ?? "").toLowerCase().includes(q) ||
        o.store_name.toLowerCase().includes(q)
    );
  }, [offers, searchText]);

  function addCartItem(name: string) {
    setCartItems((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name, checked: false },
    ]);
  }

  function toggleCartItem(id: string) {
    setCartItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
  }

  function removeCartItem(id: string) {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#ECEBE6] text-[#263447] pb-24">
      {/* Header 30% Basalt Blue */}
      <header className="bg-[#263447] text-[#ECEBE6] px-4 pt-4 pb-4 sticky top-0 z-20">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-[#ECEBE6]/70 font-medium tracking-wide uppercase">
              Radar nacional de ahorro
            </p>
            <h1 className="text-xl font-bold tracking-tight">AprovechaYa</h1>
          </div>

          <button
            type="button"
            onClick={() => setLocationModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#ECEBE6]/12 hover:bg-[#ECEBE6]/20 px-3 py-1.5 text-xs font-medium text-[#ECEBE6] transition-colors max-w-[190px]"
          >
            <MapPin className="w-3.5 h-3.5 text-[#FF7A12] shrink-0" />
            <span className="truncate">{location.label}</span>
          </button>
        </div>

        {tab === "radar" && (
          <div className="max-w-xl mx-auto mt-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#435368] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Buscar leche, pan lactal, huevos, aceite..."
                className="w-full rounded-xl bg-[#FFFFFF] text-[#263447] placeholder:text-[#435368]/70 pl-10 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#FF7A12]"
              />
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 w-full max-w-xl mx-auto px-4 pt-4 space-y-4">
        {tab === "changuito" ? (
          <ChanguitoView
            items={cartItems}
            onAddItem={addCartItem}
            onToggleItem={toggleCartItem}
            onRemoveItem={removeCartItem}
            offers={offers}
          />
        ) : (
          <>
            {/* Categorías esenciales */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    category === cat.value
                      ? "bg-[#263447] text-[#ECEBE6]"
                      : "bg-[#FFFFFF] text-[#263447] border border-[#DAD7CE] hover:border-[#263447]/40"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Barra de controles: Radio, Billetera y Vista Lista/Mapa */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <select
                  aria-label="Radio de búsqueda"
                  value={radius}
                  onChange={(e) => setRadius(Number(e.target.value))}
                  className="rounded-xl bg-[#FFFFFF] border border-[#DAD7CE] px-2.5 py-1.5 text-xs font-semibold text-[#263447] outline-none"
                >
                  {RADII.map((r) => (
                    <option key={r.value} value={r.value}>
                      Radio: {r.label}
                    </option>
                  ))}
                </select>

                <div className="inline-flex items-center gap-1 rounded-xl bg-[#FFFFFF] border border-[#DAD7CE] px-2.5 py-1.5 text-xs font-semibold text-[#263447]">
                  <Wallet className="w-3.5 h-3.5 text-[#FF7A12]" />
                  <select
                    aria-label="Billetera o banco"
                    value={selectedWallet}
                    onChange={(e) => setSelectedWallet(e.target.value)}
                    className="bg-transparent outline-none"
                  >
                    <option value="none">Sin billetera</option>
                    {walletOptions.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="inline-flex rounded-xl bg-[#FFFFFF] border border-[#DAD7CE] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    viewMode === "list"
                      ? "bg-[#263447] text-[#ECEBE6]"
                      : "text-[#435368]"
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  Lista
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("map")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    viewMode === "map"
                      ? "bg-[#263447] text-[#ECEBE6]"
                      : "text-[#435368]"
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  Mapa
                </button>
              </div>
            </div>

            {viewMode === "map" && (
              <StoreMap
                centerLat={location.lat}
                centerLng={location.lng}
                radiusMeters={radius}
                stores={stores}
                offers={filteredOffers}
              />
            )}

            {/* Listado de ofertas o estado amigable con comercios detectados */}
            {loadingData ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-28 rounded-2xl bg-[#FFFFFF] border border-[#DAD7CE] animate-pulse"
                  />
                ))}
              </div>
            ) : filteredOffers.length > 0 ? (
              <section className="space-y-3" aria-label="Ofertas cercanas">
                {filteredOffers.map((offer) => {
                  const activePromo =
                    selectedWallet !== "none"
                      ? bankPromos.find(
                          (p) =>
                            p.wallet_name === selectedWallet &&
                            (!p.chain ||
                              (offer.store_chain ?? "")
                                .toLowerCase()
                                .includes(p.chain.toLowerCase()))
                        ) ?? null
                      : null;

                  const walletCalc = computeWalletPrice(
                    offer.offer_price_ars,
                    offer.store_chain,
                    activePromo
                  );

                  return (
                    <article
                      key={offer.offer_id}
                      className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] p-4 shadow-[0_1px_2px_rgba(38,52,71,0.04)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="inline-flex items-center rounded-md bg-[#FF7A12] px-2 py-0.5 text-[11px] font-bold text-white">
                              {promoTypeLabel(offer.promo_type)}
                            </span>
                            <span className="text-xs font-medium text-[#435368]">
                              {offer.store_name} · {formatDistance(offer.distance_meters)}
                            </span>
                          </div>
                          <h2 className="text-base font-bold text-[#263447] leading-snug">
                            {offer.title}
                          </h2>
                        </div>

                        <div className="text-right shrink-0">
                          {offer.regular_price_ars && (
                            <p className="text-xs text-[#435368] line-through price-tabular">
                              {formatArs(offer.regular_price_ars)}
                            </p>
                          )}
                          <p className="text-xl font-extrabold text-[#263447] price-tabular leading-tight">
                            {formatArs(offer.offer_price_ars)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-[#ECEBE6] flex items-center justify-between gap-2 text-xs">
                        <div className="space-y-0.5">
                          <p className="text-[#435368] font-medium">
                            {formatArs(offer.effective_unit_price_ars)} / {offer.unit_label}
                          </p>
                          {walletCalc && activePromo && (
                            <p className="text-[#1E7E53] font-semibold">
                              Con {activePromo.wallet_name}:{" "}
                              {formatArs(walletCalc.finalPrice)}
                              {!walletCalc.appliesToday && " (aplica otros días)"}
                            </p>
                          )}
                        </div>

                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ECEBE6] px-2.5 py-1 text-[11px] font-semibold text-[#263447]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#1E7E53]" />
                          {offer.upvotes} confirman
                        </span>
                      </div>
                    </article>
                  );
                })}
              </section>
            ) : (
              <div className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] p-5 space-y-3">
                <div className="flex items-start gap-3">
                  <Store className="w-5 h-5 text-[#FF7A12] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h2 className="text-sm font-bold text-[#263447]">
                      Todavía no hay ofertas cargadas en esta zona
                    </h2>
                    <p className="text-xs text-[#435368] leading-relaxed">
                      Detectamos{" "}
                      <strong className="text-[#263447]">{stores.length} comercios</strong>{" "}
                      cerca de <strong>{location.label}</strong>. En la Fase 3 vas a poder
                      subir la primera oferta sacándole foto al cartel.
                    </p>
                  </div>
                </div>

                {stores.length > 0 && (
                  <ul className="divide-y divide-[#ECEBE6] pt-1">
                    {stores.slice(0, 6).map((store) => (
                      <li
                        key={store.id}
                        className="py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#263447] truncate">
                            {store.name}
                          </p>
                          {store.address && (
                            <p className="text-[#435368] truncate">{store.address}</p>
                          )}
                        </div>
                        <span className="shrink-0 font-semibold text-[#435368] price-tabular">
                          {formatDistance(store.distance_meters)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Modal informativo de Cazar Oferta (listo para Fase 3) */}
      {cazarInfoOpen && (
        <div className="fixed inset-0 z-50 bg-[#263447]/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-[#ECEBE6] rounded-t-3xl sm:rounded-3xl p-5 border border-[#DAD7CE] space-y-3">
            <h2 className="text-lg font-bold text-[#263447]">
              Cazar oferta con foto (Fase 3)
            </h2>
            <p className="text-sm text-[#435368] leading-relaxed">
              Acá vas a poder sacar una foto al cartel de la góndola en cualquier súper del
              país y nuestra IA va a leer el producto, el precio y la promo en segundos para
              compartirlo con el barrio.
            </p>
            <button
              type="button"
              onClick={() => setCazarInfoOpen(false)}
              className="w-full rounded-xl bg-[#263447] text-[#ECEBE6] py-2.5 text-sm font-semibold"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      <LocationModal
        open={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        onSelectLocation={(lat, lng, label) =>
          setLocation({ lat, lng, label, isGps: false })
        }
        onRequestGps={requestGps}
        gpsLoading={gpsLoading}
      />

      {/* Navegación inferior pensada para una sola mano */}
      <nav
        aria-label="Navegación principal"
        className="fixed bottom-0 inset-x-0 bg-[#FFFFFF] border-t border-[#DAD7CE] px-4 py-2.5 z-30"
      >
        <div className="max-w-xl mx-auto flex items-center justify-around">
          <button
            type="button"
            onClick={() => setTab("radar")}
            className={`flex flex-col items-center gap-1 text-xs ${
              tab === "radar"
                ? "text-[#263447] font-bold"
                : "text-[#435368] font-medium"
            }`}
          >
            <MapPin className="w-5 h-5" />
            <span>Cerca</span>
          </button>

          <button
            type="button"
            onClick={() => setCazarInfoOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#FF7A12] hover:bg-[#E86804] text-white px-5 py-2.5 text-sm font-bold shadow-sm transition-colors"
          >
            <Camera className="w-4 h-4" />
            <span>Cazar oferta</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("changuito")}
            className={`flex flex-col items-center gap-1 text-xs relative ${
              tab === "changuito"
                ? "text-[#263447] font-bold"
                : "text-[#435368] font-medium"
            }`}
          >
            <ShoppingBag className="w-5 h-5" />
            <span>
              Changuito{cartItems.filter((i) => !i.checked).length > 0 ? ` (${cartItems.filter((i) => !i.checked).length})` : ""}
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
