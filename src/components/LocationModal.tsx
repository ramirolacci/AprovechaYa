"use client";

import { useState } from "react";
import { Bookmark, MapPin, Navigation, Search, Trash2, X } from "lucide-react";

export interface FavoriteZone {
  id: string;
  label: string;
  lat: number;
  lng: number;
}

interface GeocodeOption {
  label: string;
  lat: number;
  lng: number;
}

interface LocationModalProps {
  open: boolean;
  onClose: () => void;
  onSelectLocation: (lat: number, lng: number, label: string) => void;
  onRequestGps: () => void;
  gpsLoading: boolean;
  currentLocation: { lat: number; lng: number; label: string };
  favoriteZones: FavoriteZone[];
  onSaveFavorite: (label: string, lat: number, lng: number) => void;
  onRemoveFavorite: (id: string) => void;
}

const QUICK_CITIES: GeocodeOption[] = [
  { label: "Hurlingham, Buenos Aires", lat: -34.5889, lng: -58.6369 },
  { label: "CABA (Obelisco), Buenos Aires", lat: -34.6037, lng: -58.3816 },
  { label: "Salta Capital, Salta", lat: -24.7821, lng: -65.4232 },
  { label: "Córdoba Capital, Córdoba", lat: -31.4201, lng: -64.1888 },
  { label: "Rosario, Santa Fe", lat: -32.9442, lng: -60.6505 },
];

export function LocationModal({
  open,
  onClose,
  onSelectLocation,
  onRequestGps,
  gpsLoading,
  currentLocation,
  favoriteZones,
  onSaveFavorite,
  onRemoveFavorite,
}: LocationModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [favName, setFavName] = useState("");

  if (!open) return null;

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(query.trim())}`);
      if (res.ok) {
        const data = (await res.json()) as { results?: GeocodeOption[] };
        setResults(data.results ?? []);
      }
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#263447]/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-[#ECEBE6] rounded-t-[28px] sm:rounded-3xl px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl border border-[#DAD7CE] space-y-4 max-h-[85vh] overflow-y-auto">
        <div className="w-10 h-1 rounded-full bg-[#DAD7CE] mx-auto sm:hidden" />
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#263447]">Elegir ubicación</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-full hover:bg-[#DAD7CE]/60 text-[#263447]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onRequestGps();
            onClose();
          }}
          disabled={gpsLoading}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#FF7A12] hover:bg-[#E86804] text-white font-bold py-3 px-4 text-sm transition-colors disabled:opacity-60"
        >
          <Navigation className="w-4 h-4" />
          <span>{gpsLoading ? "Obteniendo GPS..." : "Usar mi GPS actual"}</span>
        </button>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#435368] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar barrio o ciudad (ej. Salta, Morón)..."
              className="w-full rounded-xl bg-[#FFFFFF] border border-[#DAD7CE] pl-9 pr-3 py-2.5 text-sm text-[#263447] outline-none focus:ring-2 focus:ring-[#FF7A12]"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="rounded-xl bg-[#263447] text-[#ECEBE6] px-4 py-2.5 text-sm font-semibold hover:bg-[#263447]/90 disabled:opacity-60"
          >
            {searching ? "..." : "Ir"}
          </button>
        </form>

        {results.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#435368] uppercase tracking-wide">
              Resultados en Argentina
            </p>
            {results.map((item, idx) => (
              <button
                key={`${item.lat}-${item.lng}-${idx}`}
                type="button"
                onClick={() => {
                  const shortLabel = item.label.split(",").slice(0, 2).join(",");
                  onSelectLocation(item.lat, item.lng, shortLabel);
                  onClose();
                }}
                className="w-full text-left bg-[#FFFFFF] hover:border-[#FF7A12] border border-[#DAD7CE] rounded-xl p-3 text-xs text-[#263447] flex items-start gap-2 transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#FF7A12] shrink-0 mt-0.5" />
                <span className="line-clamp-2 font-medium">{item.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Zonas Favoritas */}
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] p-3.5 space-y-2.5">
          <p className="text-xs font-semibold text-[#435368] uppercase tracking-wide flex items-center gap-1.5">
            <Bookmark className="w-3.5 h-3.5 text-[#FF7A12]" />
            Mis zonas favoritas
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              value={favName}
              onChange={(e) => setFavName(e.target.value)}
              placeholder={`Guardar "${currentLocation.label}" como (ej. Casa)...`}
              className="flex-1 rounded-xl bg-[#ECEBE6]/60 border border-[#DAD7CE] px-3 py-2 text-xs text-[#263447] outline-none focus:ring-2 focus:ring-[#FF7A12]"
            />
            <button
              type="button"
              onClick={() => {
                const name = favName.trim() || currentLocation.label;
                onSaveFavorite(name, currentLocation.lat, currentLocation.lng);
                setFavName("");
              }}
              className="rounded-xl bg-[#263447] text-[#ECEBE6] px-3 py-2 text-xs font-semibold shrink-0"
            >
              Guardar
            </button>
          </div>

          {favoriteZones.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {favoriteZones.map((zone) => (
                <div
                  key={zone.id}
                  className="inline-flex items-center rounded-full bg-[#ECEBE6] border border-[#DAD7CE] text-xs font-medium text-[#263447]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectLocation(zone.lat, zone.lng, zone.label);
                      onClose();
                    }}
                    className="pl-3 pr-1.5 py-1 hover:text-[#FF7A12]"
                  >
                    {zone.label}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveFavorite(zone.id)}
                    aria-label={`Quitar ${zone.label}`}
                    className="pr-2 pl-0.5 py-1 text-[#435368] hover:text-[#263447]"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#435368] uppercase tracking-wide">
            Localidades rápidas
          </p>
          <div className="flex flex-wrap gap-2">
            {QUICK_CITIES.map((city) => (
              <button
                key={city.label}
                type="button"
                onClick={() => {
                  onSelectLocation(city.lat, city.lng, city.label.split(",")[0]);
                  onClose();
                }}
                className="rounded-full bg-[#FFFFFF] border border-[#DAD7CE] hover:border-[#263447] px-3 py-1.5 text-xs font-medium text-[#263447]"
              >
                {city.label.split(",")[0]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
