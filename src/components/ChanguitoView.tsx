"use client";

import { useState } from "react";
import { Check, Plus, ShoppingBag, Sparkles, Trash2 } from "lucide-react";
import type { NearbyOffer } from "@/types/database";
import { formatArs, formatDistance } from "@/lib/pricing";

export interface ShoppingItem {
  id: string;
  name: string;
  checked: boolean;
}

interface ChanguitoViewProps {
  items: ShoppingItem[];
  onAddItem: (name: string) => void;
  onToggleItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  offers: NearbyOffer[];
}

const ESSENTIALS_SUGGESTIONS = [
  "Leche",
  "Pan lactal",
  "Huevos",
  "Aceite",
  "Arroz",
  "Yerba",
  "Fideos",
];

export function ChanguitoView({
  items,
  onAddItem,
  onToggleItem,
  onRemoveItem,
  offers,
}: ChanguitoViewProps) {
  const [input, setInput] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (trimmed.length < 2) return;
    onAddItem(trimmed);
    setInput("");
  }

  // Cruce automático de tu lista contra las ofertas cercanas
  const matches = items
    .filter((item) => !item.checked)
    .map((item) => {
      const needle = item.name.toLowerCase();
      const matchedOffers = offers
        .filter((o) => o.title.toLowerCase().includes(needle))
        .sort((a, b) => a.offer_price_ars - b.offer_price_ars);
      return {
        item,
        bestOffer: matchedOffers[0] ?? null,
      };
    });

  const matchedCount = matches.filter((m) => m.bestOffer !== null).length;

  const availableSuggestions = ESSENTIALS_SUGGESTIONS.filter(
    (sug) => !items.some((i) => i.name.toLowerCase() === sug.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col space-y-4">
      {/* Título directo sobre el fondo (sin tarjeta envolvente) */}
      <div className="px-0.5 space-y-0.5">
        <h2 className="text-base font-bold text-[#263447]">Mi changuito</h2>
        <p className="text-xs text-[#435368]">
          Anotá tus esenciales para cruzarlos con las ofertas cerca tuyo.
        </p>
      </div>

      {/* Campo único estilo nativo con botón + integrado adentro */}
      <form onSubmit={handleSubmit} className="relative">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Agregar producto (ej. leche, fideos...)"
          className="w-full rounded-2xl bg-[#FFFFFF] shadow-[0_1px_2px_rgba(38,52,71,0.06)] pl-4 pr-12 py-3 text-sm text-[#263447] placeholder:text-[#435368]/60 outline-none focus:ring-2 focus:ring-[#FF7A12]/40"
        />
        <button
          type="submit"
          disabled={input.trim().length < 2}
          aria-label="Agregar al changuito"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl bg-[#FF7A12] hover:bg-[#E86804] disabled:bg-[#E2E0D9] disabled:text-[#435368]/60 text-white flex items-center justify-center transition-colors active:scale-95"
        >
          <Plus className="w-4 h-4" />
        </button>
      </form>

      {/* Sugerencias rápidas de borde a borde (edge-to-edge scroll) */}
      {availableSuggestions.length > 0 && (
        <div className="-mx-4 px-4 flex gap-1.5 overflow-x-auto no-scrollbar">
          {availableSuggestions.map((sug) => (
            <button
              key={sug}
              type="button"
              onClick={() => onAddItem(sug)}
              className="shrink-0 rounded-lg bg-[#E2E0D9] hover:bg-[#DAD7CE] px-2.5 py-1.5 text-xs font-medium text-[#263447] active:scale-95 transition-all"
            >
              + {sug}
            </button>
          ))}
        </div>
      )}

      {matchedCount > 0 && (
        <div className="bg-[#263447] text-[#ECEBE6] rounded-2xl px-4 py-3 flex items-center gap-3">
          <Sparkles className="w-4 h-4 text-[#FF7A12] shrink-0" />
          <p className="text-xs leading-relaxed">
            Tenés{" "}
            <strong className="text-[#FF7A12]">
              {matchedCount} producto{matchedCount > 1 ? "s" : ""}
            </strong>{" "}
            de tu lista en oferta cerca tuyo.
          </p>
        </div>
      )}

      {/* Lista agrupada nativa o estado vacío limpio sin tarjeta */}
      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center min-h-[34dvh] text-center px-4 space-y-2.5">
          <div className="w-12 h-12 rounded-full bg-[#E2E0D9] flex items-center justify-center">
            <ShoppingBag className="w-5 h-5 text-[#435368]" />
          </div>
          <div className="space-y-1 max-w-xs">
            <p className="text-sm font-semibold text-[#263447]">
              Tu changuito está vacío
            </p>
            <p className="text-xs text-[#435368] leading-relaxed">
              Tocá alguna sugerencia de arriba o escribí lo que necesitás comprar hoy.
            </p>
          </div>
        </div>
      ) : (
        <ul className="bg-[#FFFFFF] rounded-2xl divide-y divide-[#ECEBE6] overflow-hidden">
          {items.map((item) => {
            const match = matches.find((m) => m.item.id === item.id)?.bestOffer ?? null;
            return (
              <li
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onToggleItem(item.id)}
                  className="flex items-center gap-3 text-left flex-1 min-w-0 py-0.5"
                >
                  <span
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                      item.checked
                        ? "bg-[#1E7E53] border-[#1E7E53] text-white"
                        : "border-[#DAD7CE] bg-transparent"
                    }`}
                  >
                    {item.checked && <Check className="w-3 h-3" />}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        item.checked ? "line-through text-[#435368]" : "text-[#263447]"
                      }`}
                    >
                      {item.name}
                    </p>
                    {match && !item.checked && (
                      <p className="text-xs text-[#1E7E53] font-medium truncate">
                        {formatArs(match.offer_price_ars)} en {match.store_name} (
                        {formatDistance(match.distance_meters)})
                      </p>
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onRemoveItem(item.id)}
                  aria-label={`Eliminar ${item.name}`}
                  className="p-1.5 text-[#435368]/70 hover:text-[#263447]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
