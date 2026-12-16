"use client";

import { useEffect, useState } from "react";
import {
  Bookmark,
  ChevronRight,
  MapPin,
  Navigation,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { BottomSheet } from "./BottomSheet";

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
  gpsError: string | null;
  currentLocation: { lat: number; lng: number; label: string } | null;
  favoriteZones: FavoriteZone[];
  onSaveFavorite: (label: string, lat: number, lng: number) => void;
  onRemoveFavorite: (id: string) => void;
}

export function LocationModal({
  open,
  onClose,
  onSelectLocation,
  onRequestGps,
  gpsLoading,
  gpsError,
  currentLocation,
  favoriteZones,
  onSaveFavorite,
  onRemoveFavorite,
}: LocationModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeOption[]>([]);
  const [searching, setSearching] = useState(false);

  // Búsqueda automática con debounce (sin botón "Ir" estilo web)
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`);
        if (!cancelled && res.ok) {
          const data = (await res.json()) as { results?: GeocodeOption[] };
          setResults(data.results ?? []);
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  function handleQueryChange(next: string) {
    setQuery(next);
    if (next.trim().length < 2) {
      setResults([]);
      setSearching(false);
    }
  }

  const isCurrentSaved = currentLocation
    ? favoriteZones.some(
        (z) => z.label.toLowerCase() === currentLocation.label.toLowerCase()
      )
    : false;

  return (
    <BottomSheet open={open} onClose={onClose} maxWidthClass="sm:max-w-md">
      <div className="space-y-4">
        {/* Cabecera limpia */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#263447]">Tu ubicación</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-full hover:bg-[#DAD7CE]/60 text-[#263447]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Buscador automático estilo nativo */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#435368] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Buscar cualquier barrio o localidad de Argentina..."
            className="w-full rounded-2xl bg-[#FFFFFF] pl-10 pr-9 py-3 text-sm text-[#263447] placeholder:text-[#435368]/60 outline-none focus:ring-2 focus:ring-[#FF7A12]/40"
          />
          {query && (
            <button
              type="button"
              onClick={() => handleQueryChange("")}
              aria-label="Limpiar"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#435368]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Aviso claro si el GPS fue bloqueado o falló */}
        {gpsError && (
          <p className="text-xs text-[#263447] bg-[#FF7A12]/12 rounded-xl px-3.5 py-2.5 leading-relaxed">
            {gpsError}
          </p>
        )}

        {/* Resultados en vivo mientras escribe */}
        {query.trim().length >= 2 ? (
          <div className="bg-[#FFFFFF] rounded-2xl divide-y divide-[#ECEBE6] overflow-hidden">
            {searching ? (
              <p className="p-4 text-xs text-[#435368]">Buscando localidades...</p>
            ) : results.length === 0 ? (
              <p className="p-4 text-xs text-[#435368]">
                No encontramos coincidencias para &ldquo;{query.trim()}&rdquo;.
              </p>
            ) : (
              results.map((item, idx) => {
                const shortLabel = item.label.split(",").slice(0, 2).join(",");
                return (
                  <button
                    key={`${item.lat}-${item.lng}-${idx}`}
                    type="button"
                    onClick={() => {
                      onSelectLocation(item.lat, item.lng, shortLabel);
                      onClose();
                    }}
                    className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-[#ECEBE6]/40 active:bg-[#ECEBE6]/70 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <MapPin className="w-4 h-4 text-[#FF7A12] shrink-0" />
                      <span className="text-xs font-medium text-[#263447] line-clamp-2">
                        {item.label}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#435368] shrink-0" />
                  </button>
                );
              })
            )}
          </div>
        ) : (
          <>
            {/* Lista de acciones rápidas estilo UITableView / Material List */}
            <div className="bg-[#FFFFFF] rounded-2xl divide-y divide-[#ECEBE6] overflow-hidden">
              <button
                type="button"
                onClick={onRequestGps}
                disabled={gpsLoading}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#ECEBE6]/40 active:bg-[#ECEBE6]/70 transition-colors disabled:opacity-60"
              >
                <div className="flex items-center gap-3">
                  <Navigation className="w-4 h-4 text-[#FF7A12] shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-[#263447]">
                      {gpsLoading ? "Obteniendo GPS..." : "Usar mi ubicación actual"}
                    </p>
                    <p className="text-[11px] text-[#435368]">
                      Detectar automáticamente por GPS
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#435368] shrink-0" />
              </button>

              {currentLocation && !isCurrentSaved && (
                <button
                  type="button"
                  onClick={() =>
                    onSaveFavorite(
                      currentLocation.label,
                      currentLocation.lat,
                      currentLocation.lng
                    )
                  }
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#ECEBE6]/40 active:bg-[#ECEBE6]/70 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Bookmark className="w-4 h-4 text-[#263447] shrink-0" />
                    <span className="text-xs font-semibold text-[#263447] truncate">
                      Guardar &ldquo;{currentLocation.label}&rdquo; en favoritas
                    </span>
                  </div>
                  <span className="text-xs font-bold text-[#FF7A12] shrink-0">
                    Guardar
                  </span>
                </button>
              )}
            </div>

            {/* Zonas favoritas guardadas */}
            {favoriteZones.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-[#435368] uppercase tracking-wider px-1">
                  Favoritas
                </p>
                <div className="bg-[#FFFFFF] rounded-2xl divide-y divide-[#ECEBE6] overflow-hidden">
                  {favoriteZones.map((zone) => (
                    <div
                      key={zone.id}
                      className="flex items-center justify-between px-4 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectLocation(zone.lat, zone.lng, zone.label);
                          onClose();
                        }}
                        className="flex items-center gap-3 flex-1 text-left min-w-0 py-0.5"
                      >
                        <Bookmark className="w-4 h-4 text-[#FF7A12] shrink-0" />
                        <span className="text-sm font-medium text-[#263447] truncate">
                          {zone.label}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveFavorite(zone.id)}
                        aria-label={`Quitar ${zone.label}`}
                        className="p-1.5 text-[#435368] hover:text-[#263447]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Guía clara de cobertura en toda Argentina */}
            <p className="text-xs text-[#435368] text-center px-2 leading-relaxed">
              Podés buscar cualquier localidad o barrio de toda Argentina arriba (ej.{" "}
              <span className="font-medium text-[#263447]">
                Tres Cerritos Salta, Morón, Palermo, Nueva Córdoba
              </span>
              ).
            </p>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
