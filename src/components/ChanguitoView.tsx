"use client";

import { useState } from "react";
import { Plus, Trash2, Check, ShoppingBag, Sparkles } from "lucide-react";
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

const ESSENTIALS_SUGGESTIONS = ["Leche", "Pan lactal", "Huevos", "Aceite", "Arroz", "Yerba"];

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

  return (
    <div className="space-y-4">
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#263447]">Mi Changuito Inteligente</h2>
            <p className="text-xs text-[#435368]">
              Cargá tus esenciales y los cruzamos con las ofertas del barrio.
            </p>
          </div>
          <ShoppingBag className="w-5 h-5 text-[#FF7A12]" />
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ej: Leche, fideos, jabón..."
            className="flex-1 rounded-xl bg-[#ECEBE6]/60 border border-[#DAD7CE] px-3.5 py-2.5 text-sm text-[#263447] outline-none focus:ring-2 focus:ring-[#FF7A12]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-[#263447] text-[#ECEBE6] px-4 py-2.5 text-sm font-semibold hover:bg-[#263447]/90"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {ESSENTIALS_SUGGESTIONS.map((sug) => {
            const exists = items.some((i) => i.name.toLowerCase() === sug.toLowerCase());
            if (exists) return null;
            return (
              <button
                key={sug}
                type="button"
                onClick={() => onAddItem(sug)}
                className="rounded-full bg-[#ECEBE6] hover:bg-[#DAD7CE] px-2.5 py-1 text-[11px] font-medium text-[#263447] transition-colors"
              >
                + {sug}
              </button>
            );
          })}
        </div>
      </div>

      {matchedCount > 0 && (
        <div className="bg-[#263447] text-[#ECEBE6] rounded-2xl p-4 flex items-center gap-3">
          <Sparkles className="w-5 h-5 text-[#FF7A12] shrink-0" />
          <p className="text-xs leading-relaxed">
            Encontramos{" "}
            <strong className="text-[#FF7A12]">
              {matchedCount} producto{matchedCount > 1 ? "s" : ""}
            </strong>{" "}
            de tu lista en oferta cerca tuyo.
          </p>
        </div>
      )}

      {items.length === 0 ? (
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] p-6 text-center text-sm text-[#435368]">
          Tu changuito está vacío. Agregá arriba lo que necesitás comprar hoy.
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => {
            const match = matches.find((m) => m.item.id === item.id)?.bestOffer ?? null;
            return (
              <li
                key={item.id}
                className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] p-3.5 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onToggleItem(item.id)}
                  className="flex items-center gap-3 text-left flex-1 min-w-0"
                >
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      item.checked
                        ? "bg-[#1E7E53] border-[#1E7E53] text-white"
                        : "border-[#DAD7CE] bg-[#ECEBE6]/40"
                    }`}
                  >
                    {item.checked && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-semibold truncate ${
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
                  className="p-1.5 text-[#435368] hover:text-[#263447]"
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
