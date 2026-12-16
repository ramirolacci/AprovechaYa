"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Camera,
  Check,
  ChevronDown,
  List,
  Map as MapIcon,
  MapPin,
  Search,
  ShoppingBag,
  Store,
  ThumbsDown,
  ThumbsUp,
  User,
  Wallet,
  WifiOff,
  X,
} from "lucide-react";
import type { BankPromo, NearbyOffer, NearbyStore, OfferCategory } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import {
  computeWalletPrice,
  formatArs,
  formatDistance,
  promoTypeLabel,
} from "@/lib/pricing";
import {
  formatMinutesAgo,
  loadOfflineSnapshot,
  saveOfflineSnapshot,
} from "@/lib/offline-cache";
import { LocationModal, type FavoriteZone } from "./LocationModal";
import { ChanguitoView, type ShoppingItem } from "./ChanguitoView";
import { BilleterasView } from "./BilleterasView";
import { CuentaView } from "./CuentaView";
import { AuthModal } from "./AuthModal";
import { CazarOfertaModal } from "./CazarOfertaModal";
import { InstallPwaBanner } from "./InstallPwaBanner";
import { BrandLogo } from "./BrandLogo";
import { RadarLoader } from "./RadarLoader";
import { BottomSheet } from "./BottomSheet";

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
const STORAGE_KEY_FAVS = "aprovechaya_favorite_zones_v1";
const STORAGE_KEY_LAST_LOC = "aprovechaya_last_location_v1";

interface LocationState {
  lat: number;
  lng: number;
  label: string;
  isGps: boolean;
}

export function AprovechaYaApp() {
  const [location, setLocation] = useState<LocationState | null>(null);
  const [locationStatus, setLocationStatus] = useState<
    "detecting" | "ready" | "needs_choice"
  >("detecting");
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [locationModalOpen, setLocationModalOpen] = useState(false);

  const [radius, setRadius] = useState(1500);
  const [category, setCategory] = useState<OfferCategory | "all">("all");
  const [searchText, setSearchText] = useState("");
  const [selectedWallet, setSelectedWallet] = useState<string>("none");

  const [tab, setTab] = useState<"radar" | "billeteras" | "changuito" | "cuenta">(
    "radar"
  );
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cazarModalOpen, setCazarModalOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState<"radius" | "wallet" | null>(null);
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [offlineInfo, setOfflineInfo] = useState<number | null>(null);

  const [favoriteZones, setFavoriteZones] = useState<FavoriteZone[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY_FAVS);
      return saved ? (JSON.parse(saved) as FavoriteZone[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_FAVS, JSON.stringify(favoriteZones));
    } catch {
      // Ignorar si storage está bloqueado
    }
  }, [favoriteZones]);

  const [offers, setOffers] = useState<NearbyOffer[]>([]);
  const [stores, setStores] = useState<NearbyStore[]>([]);
  const [bankPromos, setBankPromos] = useState<BankPromo[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadingStores, setLoadingStores] = useState(true);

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

  // Sesión de usuario Supabase
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ? { id: data.user.id, email: data.user.email } : null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(
        session?.user ? { id: session.user.id, email: session.user.email } : null
      );
    });
    return () => subscription.unsubscribe();
  }, []);

  const persistLocation = useCallback((next: LocationState) => {
    setLocation(next);
    setLocationStatus("ready");
    try {
      window.localStorage.setItem(STORAGE_KEY_LAST_LOC, JSON.stringify(next));
    } catch {
      // Ignorar si storage está bloqueado
    }
  }, []);

  const resolveGpsLabel = useCallback(
    async (lat: number, lng: number) => {
      try {
        const res = await fetch(`/api/geocode/reverse?lat=${lat}&lng=${lng}`);
        if (res.ok) {
          const data = (await res.json()) as { label?: string };
          if (data.label) {
            persistLocation({ lat, lng, label: data.label, isGps: true });
            return;
          }
        }
      } catch {
        // Fallback si falla reverse geocoding
      }
      persistLocation({ lat, lng, label: "Mi ubicación", isGps: true });
    },
    [persistLocation]
  );

  const requestGps = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsError(
        "Tu navegador no soporta GPS o está bloqueado. Buscá tu localidad abajo:"
      );
      setLocationStatus("needs_choice");
      setLocationModalOpen(true);
      return;
    }
    setGpsError(null);
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await resolveGpsLabel(pos.coords.latitude, pos.coords.longitude);
        setGpsLoading(false);
        setLocationModalOpen(false);
      },
      (err) => {
        setGpsLoading(false);
        setGpsError(
          err.code === 1
            ? "Permiso de ubicación denegado en el navegador. Buscá tu barrio abajo:"
            : "No pudimos obtener tu señal GPS ahora. Buscá tu barrio abajo:"
        );
        setLocationStatus("needs_choice");
        setLocationModalOpen(true);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [resolveGpsLabel]);

  // Al abrir: intenta GPS; si falla o no hay permiso, usa última zona guardada o pide elegir
  useEffect(() => {
    let savedLoc: LocationState | null = null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_LAST_LOC);
      if (raw) savedLoc = JSON.parse(raw) as LocationState;
    } catch {
      // Ignorar
    }

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          void resolveGpsLabel(pos.coords.latitude, pos.coords.longitude);
        },
        () => {
          if (savedLoc) {
            setLocation(savedLoc);
            setLocationStatus("ready");
          } else {
            setLocationStatus("needs_choice");
            setLoadingData(false);
            setLoadingStores(false);
          }
        },
        { timeout: 5000 }
      );
    } else if (savedLoc) {
      queueMicrotask(() => {
        setLocation(savedLoc);
        setLocationStatus("ready");
      });
    } else {
      queueMicrotask(() => {
        setLocationStatus("needs_choice");
        setLoadingData(false);
        setLoadingStores(false);
      });
    }
  }, [resolveGpsLabel]);

  // Cargar ofertas + descubrir comercios cercanos en cualquier localidad del país
  useEffect(() => {
    if (!location) return;
    const currentLoc = location;
    let cancelled = false;
    async function loadAreaData() {
      setLoadingData(true);
      setLoadingStores(true);
      const catParam = category !== "all" ? `&category=${category}` : "";

      // 1. Ofertas desde Supabase (rápido ~150ms): no bloqueamos esperando a OpenStreetMap
      const offersPromise = fetch(
        `/api/offers/nearby?lat=${currentLoc.lat}&lng=${currentLoc.lng}&radius=${radius}${catParam}`
      )
        .then(async (res) => {
          if (!res.ok) throw new Error("offers_error");
          const data = (await res.json()) as {
            offers: NearbyOffer[];
            bankPromos: BankPromo[];
          };
          if (!cancelled) {
            setOffers(data.offers ?? []);
            setBankPromos(data.bankPromos ?? []);
            setOfflineInfo(null);
            setLoadingData(false);
          }
          return data;
        })
        .catch(() => {
          if (!cancelled) {
            const cached = loadOfflineSnapshot();
            if (cached) {
              setOffers(cached.offers);
              setStores(cached.stores);
              setBankPromos(cached.bankPromos);
              setOfflineInfo(cached.savedAt);
            }
            setLoadingData(false);
          }
          return null;
        });

      // 2. Descubrimiento de comercios en paralelo (Overpass API puede demorar 2-5s en zonas nuevas)
      const storesPromise = fetch("/api/stores/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: currentLoc.lat,
          lng: currentLoc.lng,
          radius,
        }),
      })
        .then(async (res) => {
          if (!res.ok) return null;
          const data = (await res.json()) as { stores: NearbyStore[] };
          if (!cancelled) {
            setStores(data.stores ?? []);
          }
          return data.stores ?? [];
        })
        .catch(() => null)
        .finally(() => {
          if (!cancelled) setLoadingStores(false);
        });

      const [offersData, storesData] = await Promise.all([offersPromise, storesPromise]);
      if (!cancelled && (offersData || storesData)) {
        saveOfflineSnapshot({
          locationLabel: currentLoc.label,
          lat: currentLoc.lat,
          lng: currentLoc.lng,
          offers: offersData?.offers ?? offers,
          stores: storesData ?? stores,
          bankPromos: offersData?.bankPromos ?? bankPromos,
          savedAt: Date.now(),
        });
      }
    }

    loadAreaData();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location?.lat, location?.lng, location?.label, radius, category, refreshKey]);

  function handleSaveFavorite(label: string, lat: number, lng: number) {
    setFavoriteZones((prev) => [
      ...prev.filter((z) => z.label.toLowerCase() !== label.toLowerCase()),
      { id: `${Date.now()}`, label, lat, lng },
    ]);
  }

  function handleRemoveFavorite(id: string) {
    setFavoriteZones((prev) => prev.filter((z) => z.id !== id));
  }

  async function handleVote(offerId: string, vote: 1 | -1) {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setVotingId(offerId);
    try {
      const res = await fetch(`/api/offers/${offerId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vote }),
      });
      if (res.ok) {
        setRefreshKey((k) => k + 1);
      }
    } finally {
      setVotingId(null);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
  }

  function handleOpenCazar() {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setCazarModalOpen(true);
  }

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
      {/* AppBar nativa compacta (30% Basalt Blue) */}
      <header className="bg-[#263447] text-[#ECEBE6] px-4 py-3 sticky top-0 z-20">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size={32} className="shrink-0" />
            <div className="min-w-0">
              <h1 className="text-base font-bold tracking-tight leading-tight text-[#ECEBE6]">
                AprovechaYa
              </h1>
              <p className="text-[11px] text-[#ECEBE6]/70 leading-tight">
                Radar de ahorro
              </p>
            </div>
          </div>

          {/* Selector de ubicación limpio sin cápsula artificial */}
          <button
            type="button"
            onClick={() => setLocationModalOpen(true)}
            className="inline-flex items-center gap-1 py-1 pl-2 pr-1 text-xs font-semibold text-[#ECEBE6] active:opacity-70 transition-opacity max-w-[175px]"
          >
            <MapPin className="w-3.5 h-3.5 text-[#FF7A12] shrink-0" />
            <span className="truncate">
              {location?.label ??
                (locationStatus === "detecting" ? "Ubicando..." : "Elegir zona")}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#ECEBE6]/65 shrink-0" />
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col w-full max-w-xl mx-auto px-4 pt-4 space-y-4">
        <InstallPwaBanner />

        {offlineInfo && (
          <div className="bg-[#FFFFFF] border border-[#FF7A12]/50 rounded-2xl px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#263447]">
            <WifiOff className="w-4 h-4 text-[#FF7A12] shrink-0" />
            <span>
              Sin conexión · Mostrando últimas ofertas guardadas (
              {formatMinutesAgo(offlineInfo)}).
            </span>
          </div>
        )}

        {tab === "changuito" ? (
          <ChanguitoView
            items={cartItems}
            onAddItem={addCartItem}
            onToggleItem={toggleCartItem}
            onRemoveItem={removeCartItem}
            offers={offers}
          />
        ) : tab === "billeteras" ? (
          <BilleterasView
            bankPromos={bankPromos}
            selectedWallet={selectedWallet}
            onSelectWallet={(wallet) => {
              setSelectedWallet(wallet);
              if (wallet !== "none") setTab("radar");
            }}
          />
        ) : tab === "cuenta" ? (
          <CuentaView
            user={user}
            onOpenAuth={() => setAuthModalOpen(true)}
            onSignOut={handleSignOut}
            onOpenLocation={() => setLocationModalOpen(true)}
            currentLocationLabel={location?.label ?? "Sin elegir"}
            favoriteCount={favoriteZones.length}
          />
        ) : (
          <>
            {/* Buscador nativo limpio con botón para limpiar */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#435368] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Buscar leche, pan lactal, huevos..."
                className="w-full rounded-2xl bg-[#FFFFFF] shadow-[0_1px_2px_rgba(38,52,71,0.06)] text-[#263447] placeholder:text-[#435368]/60 pl-10 pr-9 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#FF7A12]/40"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => setSearchText("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#435368] hover:bg-[#ECEBE6]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Categorías estilo tabs nativas con indicador inferior (sin cápsulas repetitivas) */}
            <div className="flex gap-5 overflow-x-auto no-scrollbar border-b border-[#DAD7CE]">
              {CATEGORIES.map((cat) => {
                const active = category === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setCategory(cat.value)}
                    className={`shrink-0 pb-2 text-xs transition-colors relative ${
                      active
                        ? "text-[#263447] font-bold"
                        : "text-[#435368] font-medium hover:text-[#263447]"
                    }`}
                  >
                    {cat.label}
                    {active && (
                      <span className="absolute bottom-0 inset-x-0 h-[2.5px] rounded-full bg-[#FF7A12]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Barra de controles tonal (sin bordes duros) — solo visible cuando hay zona elegida */}
            {location && locationStatus === "ready" && (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setPickerOpen("radius")}
                    className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#E2E0D9] hover:bg-[#DAD7CE] px-2.5 py-1.5 text-xs font-semibold text-[#263447] active:scale-95 transition-all"
                  >
                    <span>{RADII.find((r) => r.value === radius)?.label ?? "1,5 km"}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#435368]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setPickerOpen("wallet")}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold active:scale-95 transition-all ${
                      selectedWallet !== "none"
                        ? "bg-[#FF7A12]/15 text-[#263447]"
                        : "bg-[#E2E0D9] hover:bg-[#DAD7CE] text-[#263447]"
                    }`}
                  >
                    <Wallet className="w-3.5 h-3.5 text-[#FF7A12]" />
                    <span>
                      {selectedWallet === "none" ? "Billetera" : selectedWallet}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#435368]" />
                  </button>
                </div>

                {/* Toggle único estilo app nativa (Mercado Libre / Airbnb) */}
                <button
                  type="button"
                  onClick={() => setViewMode(viewMode === "list" ? "map" : "list")}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-[#263447] text-[#ECEBE6] px-3 py-1.5 text-xs font-semibold active:scale-95 transition-all"
                >
                  {viewMode === "list" ? (
                    <>
                      <MapIcon className="w-3.5 h-3.5 text-[#FF7A12]" />
                      <span>Ver mapa</span>
                    </>
                  ) : (
                    <>
                      <List className="w-3.5 h-3.5 text-[#FF7A12]" />
                      <span>Ver lista</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {viewMode === "map" && location && (
              <StoreMap
                centerLat={location.lat}
                centerLng={location.lng}
                radiusMeters={radius}
                stores={stores}
                offers={filteredOffers}
              />
            )}

            {/* Listado de ofertas o estado amigable con comercios detectados */}
            {locationStatus === "needs_choice" || !location ? (
              <div className="flex-1 flex flex-col items-center justify-center min-h-[44dvh] text-center px-2 space-y-5">
                <div className="w-16 h-16 rounded-full bg-[#263447] flex items-center justify-center shadow-sm">
                  <MapPin className="w-7 h-7 text-[#FF7A12]" />
                </div>
                <div className="space-y-1.5 max-w-xs">
                  <h2 className="text-lg font-bold text-[#263447]">
                    ¿Dónde querés buscar ofertas?
                  </h2>
                  <p className="text-xs text-[#435368] leading-relaxed">
                    Activá tu GPS o elegí tu barrio para ver los supermercados y promos
                    cerca tuyo.
                  </p>
                </div>
                <div className="w-full max-w-xs space-y-2.5">
                  <button
                    type="button"
                    onClick={requestGps}
                    className="w-full rounded-2xl bg-[#FF7A12] hover:bg-[#E86804] text-white py-3.5 text-sm font-bold active:scale-[0.98] transition-all"
                  >
                    Usar mi ubicación actual
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocationModalOpen(true)}
                    className="w-full rounded-2xl bg-[#E2E0D9] hover:bg-[#DAD7CE] text-[#263447] py-3.5 text-sm font-semibold active:scale-[0.98] transition-all"
                  >
                    Elegir localidad manualmente
                  </button>
                </div>
              </div>
            ) : loadingData ? (
              <RadarLoader
                label="Buscando ofertas cerca tuyo"
                sublabel={`Explorando ${location.label}...`}
              />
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

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={votingId === offer.offer_id}
                            onClick={() => handleVote(offer.offer_id, 1)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#ECEBE6] hover:bg-[#DAD7CE] px-2.5 py-1 text-[11px] font-semibold text-[#263447] disabled:opacity-50"
                            title="Confirmar que sigue vigente"
                          >
                            <ThumbsUp className="w-3.5 h-3.5 text-[#1E7E53]" />
                            {offer.upvotes}
                          </button>
                          <button
                            type="button"
                            disabled={votingId === offer.offer_id}
                            onClick={() => handleVote(offer.offer_id, -1)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#ECEBE6] hover:bg-[#DAD7CE] px-2.5 py-1 text-[11px] font-semibold text-[#435368] disabled:opacity-50"
                            title="Reportar que ya subió o no está"
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                            {offer.downvotes}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            ) : loadingStores ? (
              <RadarLoader
                compact
                label={`Detectando comercios en ${location.label}`}
                sublabel="Buscando supermercados y autoservicios cercanos..."
              />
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
                      cerca de <strong>{location.label}</strong>. Tocá{" "}
                      <strong className="text-[#FF7A12]">Cazar</strong> abajo para
                      subir la primera oferta del barrio sacándole foto al cartel.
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

      {/* Bottom Sheet nativo para Radio o Billetera */}
      <BottomSheet
        open={pickerOpen !== null}
        onClose={() => setPickerOpen(null)}
        maxWidthClass="sm:max-w-sm"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#263447]">
              {pickerOpen === "radius"
                ? "Radio de búsqueda"
                : "Elegir billetera o banco"}
            </h2>
            <button
              type="button"
              onClick={() => setPickerOpen(null)}
              aria-label="Cerrar"
              className="p-1.5 rounded-full hover:bg-[#DAD7CE]/60 text-[#263447]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2">
            {pickerOpen === "radius" ? (
              RADII.map((r) => {
                const active = radius === r.value;
                return (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => {
                      setRadius(r.value);
                      setPickerOpen(null);
                    }}
                    className={`w-full flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors ${
                      active
                        ? "bg-[#263447] text-[#ECEBE6] border-[#263447]"
                        : "bg-[#FFFFFF] text-[#263447] border-[#DAD7CE]"
                    }`}
                  >
                    <span>Hasta {r.label}</span>
                    {active && <Check className="w-4 h-4 text-[#FF7A12]" />}
                  </button>
                );
              })
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedWallet("none");
                    setPickerOpen(null);
                  }}
                  className={`w-full flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors ${
                    selectedWallet === "none"
                      ? "bg-[#263447] text-[#ECEBE6] border-[#263447]"
                      : "bg-[#FFFFFF] text-[#263447] border-[#DAD7CE]"
                  }`}
                >
                  <span>Sin billetera (ver precio base)</span>
                  {selectedWallet === "none" && (
                    <Check className="w-4 h-4 text-[#FF7A12]" />
                  )}
                </button>
                {walletOptions.map((w) => {
                  const active = selectedWallet === w;
                  return (
                    <button
                      key={w}
                      type="button"
                      onClick={() => {
                        setSelectedWallet(w);
                        setPickerOpen(null);
                      }}
                      className={`w-full flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors ${
                        active
                          ? "bg-[#263447] text-[#ECEBE6] border-[#263447]"
                          : "bg-[#FFFFFF] text-[#263447] border-[#DAD7CE]"
                      }`}
                    >
                      <span>{w}</span>
                      {active && <Check className="w-4 h-4 text-[#FF7A12]" />}
                    </button>
                  );
                })}
              </>
            )}
          </div>
        </div>
      </BottomSheet>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => setRefreshKey((k) => k + 1)}
      />

      {user && (
        <CazarOfertaModal
          open={cazarModalOpen}
          onClose={() => setCazarModalOpen(false)}
          stores={stores}
          userId={user.id}
          onPublished={() => setRefreshKey((k) => k + 1)}
        />
      )}

      <LocationModal
        open={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        onSelectLocation={(lat, lng, label) => {
          setGpsError(null);
          persistLocation({ lat, lng, label, isGps: false });
        }}
        onRequestGps={requestGps}
        gpsLoading={gpsLoading}
        gpsError={gpsError}
        currentLocation={location}
        favoriteZones={favoriteZones}
        onSaveFavorite={handleSaveFavorite}
        onRemoveFavorite={handleRemoveFavorite}
      />

      {/* Navegación inferior estilo app nativa con botón central sobresaliente */}
      <nav
        aria-label="Navegación principal"
        className="fixed bottom-0 inset-x-0 bg-[#FFFFFF] border-t border-[#DAD7CE] px-2 pt-1.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] z-30 shadow-[0_-2px_10px_rgba(38,52,71,0.06)]"
      >
        <div className="max-w-xl mx-auto grid grid-cols-5 items-end">
          <button
            type="button"
            onClick={() => setTab("radar")}
            className={`flex flex-col items-center gap-0.5 py-1 text-[11px] ${
              tab === "radar"
                ? "text-[#263447] font-bold"
                : "text-[#435368] font-medium"
            }`}
          >
            <MapPin className={`w-5 h-5 ${tab === "radar" ? "text-[#FF7A12]" : ""}`} />
            <span>Cerca</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("billeteras")}
            className={`flex flex-col items-center gap-0.5 py-1 text-[11px] ${
              tab === "billeteras"
                ? "text-[#263447] font-bold"
                : "text-[#435368] font-medium"
            }`}
          >
            <Wallet
              className={`w-5 h-5 ${tab === "billeteras" ? "text-[#FF7A12]" : ""}`}
            />
            <span>Billeteras</span>
          </button>

          {/* Botón central redondo sobresaliente */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={handleOpenCazar}
              aria-label="Cazar oferta"
              className="-mt-7 w-14 h-14 rounded-full bg-[#FF7A12] hover:bg-[#E86804] active:scale-95 text-white flex items-center justify-center shadow-lg ring-4 ring-[#ECEBE6] transition-all"
            >
              <Camera className="w-6 h-6" />
            </button>
            <span className="text-[11px] font-bold text-[#263447] mt-1">Cazar</span>
          </div>

          <button
            type="button"
            onClick={() => setTab("changuito")}
            className={`flex flex-col items-center gap-0.5 py-1 text-[11px] relative ${
              tab === "changuito"
                ? "text-[#263447] font-bold"
                : "text-[#435368] font-medium"
            }`}
          >
            <div className="relative">
              <ShoppingBag
                className={`w-5 h-5 ${tab === "changuito" ? "text-[#FF7A12]" : ""}`}
              />
              {cartItems.filter((i) => !i.checked).length > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 rounded-full bg-[#FF7A12] text-white text-[10px] font-bold flex items-center justify-center px-1">
                  {cartItems.filter((i) => !i.checked).length}
                </span>
              )}
            </div>
            <span>Changuito</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("cuenta")}
            className={`flex flex-col items-center gap-0.5 py-1 text-[11px] ${
              tab === "cuenta"
                ? "text-[#263447] font-bold"
                : "text-[#435368] font-medium"
            }`}
          >
            <User className={`w-5 h-5 ${tab === "cuenta" ? "text-[#FF7A12]" : ""}`} />
            <span>Cuenta</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
