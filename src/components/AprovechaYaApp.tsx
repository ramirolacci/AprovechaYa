"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Camera,
  List,
  LogIn,
  LogOut,
  Map as MapIcon,
  MapPin,
  Search,
  ShoppingBag,
  Store,
  ThumbsDown,
  ThumbsUp,
  Wallet,
  WifiOff,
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
import { AuthModal } from "./AuthModal";
import { CazarOfertaModal } from "./CazarOfertaModal";
import { InstallPwaBanner } from "./InstallPwaBanner";
import { BrandLogo } from "./BrandLogo";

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
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cazarModalOpen, setCazarModalOpen] = useState(false);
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
      setLoadingStores(true);
      const catParam = category !== "all" ? `&category=${category}` : "";

      // 1. Ofertas desde Supabase (rápido ~150ms): no bloqueamos esperando a OpenStreetMap
      const offersPromise = fetch(
        `/api/offers/nearby?lat=${location.lat}&lng=${location.lng}&radius=${radius}${catParam}`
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
          lat: location.lat,
          lng: location.lng,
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
          locationLabel: location.label,
          lat: location.lat,
          lng: location.lng,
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
  }, [location.lat, location.lng, location.label, radius, category, refreshKey]);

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
      {/* Header 30% Basalt Blue */}
      <header className="bg-[#263447] text-[#ECEBE6] px-4 pt-4 pb-4 sticky top-0 z-20">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={34} />
            <div>
              <p className="text-[10px] text-[#ECEBE6]/70 font-medium tracking-wide uppercase leading-none">
                Radar de ahorro
              </p>
              <h1 className="text-lg font-bold tracking-tight leading-tight">
                AprovechaYa
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ECEBE6]/12 hover:bg-[#ECEBE6]/20 px-3 py-1.5 text-xs font-medium text-[#ECEBE6] transition-colors max-w-[160px]"
            >
              <MapPin className="w-3.5 h-3.5 text-[#FF7A12] shrink-0" />
              <span className="truncate">{location.label}</span>
            </button>

            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                title={`Salir (${user.email ?? "usuario"})`}
                className="inline-flex items-center gap-1 rounded-full bg-[#ECEBE6]/12 hover:bg-[#ECEBE6]/20 px-2.5 py-1.5 text-xs font-medium text-[#ECEBE6]"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-full bg-[#FF7A12] hover:bg-[#E86804] px-3 py-1.5 text-xs font-bold text-white"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Entrar</span>
              </button>
            )}
          </div>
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
              <div className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] py-10 px-6 flex flex-col items-center justify-center text-center space-y-3">
                <BrandLogo size={48} animated />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#263447]">
                    Buscando ofertas cerca tuyo
                  </p>
                  <p className="text-xs text-[#435368]">
                    Consultando precios en {location.label}...
                  </p>
                </div>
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
            ) : (
              <div className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] p-5 space-y-3">
                {loadingStores ? (
                  <div className="flex items-center gap-3 py-2">
                    <BrandLogo size={32} animated />
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-[#263447]">
                        Detectando comercios en {location.label}...
                      </p>
                      <p className="text-xs text-[#435368]">
                        Buscando supermercados y autoservicios cercanos.
                      </p>
                    </div>
                  </div>
                ) : (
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
                        <strong className="text-[#FF7A12]">Cazar oferta</strong> abajo para
                        subir la primera oferta del barrio sacándole foto al cartel.
                      </p>
                    </div>
                  </div>
                )}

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

        <footer className="pt-4 pb-2 text-center text-[11px] text-[#435368] flex items-center justify-center gap-3">
          <Link href="/privacidad" className="hover:text-[#263447] underline">
            Privacidad
          </Link>
          <span>·</span>
          <Link href="/terminos" className="hover:text-[#263447] underline">
            Términos de uso
          </Link>
        </footer>
      </main>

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
        onSelectLocation={(lat, lng, label) =>
          setLocation({ lat, lng, label, isGps: false })
        }
        onRequestGps={requestGps}
        gpsLoading={gpsLoading}
        currentLocation={location}
        favoriteZones={favoriteZones}
        onSaveFavorite={handleSaveFavorite}
        onRemoveFavorite={handleRemoveFavorite}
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
            onClick={handleOpenCazar}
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
