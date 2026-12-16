"use client";

import { Calendar, CheckCircle2, ChevronRight } from "lucide-react";
import type { BankPromo } from "@/types/database";
import { formatArs } from "@/lib/pricing";

interface BilleterasViewProps {
  bankPromos: BankPromo[];
  selectedWallet: string;
  onSelectWallet: (walletName: string) => void;
}

const DAY_NAMES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function getWalletBadgeStyle(walletName: string): {
  bg: string;
  initials: string;
} {
  const name = walletName.toLowerCase();
  if (name.includes("cuenta dni")) return { bg: "#007A3D", initials: "DNI" };
  if (name.includes("modo")) return { bg: "#00A859", initials: "M" };
  if (name.includes("mercado pago")) return { bg: "#009EE3", initials: "MP" };
  if (name.includes("carrefour")) return { bg: "#004E9A", initials: "MC" };
  if (name.includes("ualá") || name.includes("uala")) {
    return { bg: "#E63946", initials: "U" };
  }
  if (name.includes("naranja")) return { bg: "#FF6600", initials: "NX" };
  return {
    bg: "#263447",
    initials: walletName.slice(0, 2).toUpperCase(),
  };
}

export function BilleterasView({
  bankPromos,
  selectedWallet,
  onSelectWallet,
}: BilleterasViewProps) {
  const today = new Date().getDay();

  const sorted = [...bankPromos].sort((a, b) => {
    const aToday = a.valid_days.includes(today) ? 1 : 0;
    const bToday = b.valid_days.includes(today) ? 1 : 0;
    return bToday - aToday || b.discount_percent - a.discount_percent;
  });

  return (
    <div className="space-y-4">
      <div className="px-0.5 space-y-0.5">
        <h2 className="text-base font-bold text-[#263447]">
          Descuentos por billetera
        </h2>
        <p className="text-xs text-[#435368]">
          Elegí con qué pagás para ver el precio final real en el radar.
        </p>
      </div>

      {sorted.length === 0 ? (
        <div className="bg-[#FFFFFF] rounded-2xl p-6 text-center text-xs text-[#435368]">
          Todavía no hay promociones bancarias cargadas.
        </div>
      ) : (
        <div className="space-y-2.5">
          {sorted.map((promo) => {
            const appliesToday = promo.valid_days.includes(today);
            const isSelected = selectedWallet === promo.wallet_name;
            const badge = getWalletBadgeStyle(promo.wallet_name);
            const daysText =
              promo.valid_days.length === 7
                ? "Todos los días"
                : promo.valid_days.map((d) => DAY_NAMES[d]).join(", ");

            return (
              <button
                key={promo.id}
                type="button"
                onClick={() =>
                  onSelectWallet(isSelected ? "none" : promo.wallet_name)
                }
                className={`w-full text-left bg-[#FFFFFF] rounded-2xl p-4 space-y-3 transition-all active:scale-[0.99] border ${
                  isSelected
                    ? "border-[#FF7A12] ring-1 ring-[#FF7A12]/30"
                    : "border-[#DAD7CE]/80"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {/* Monograma con color identificatorio sutil (sin logos con copyright) */}
                    <div
                      className="w-10 h-10 rounded-xl text-white text-xs font-extrabold flex items-center justify-center shrink-0 tracking-tight"
                      style={{ backgroundColor: badge.bg }}
                    >
                      {badge.initials}
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-[#263447]">
                          {promo.wallet_name}
                        </span>
                        <span className="inline-flex items-center rounded-md bg-[#263447] px-1.5 py-0.5 text-[11px] font-bold text-[#ECEBE6] price-tabular">
                          {promo.discount_percent}% OFF
                        </span>
                        {promo.chain && (
                          <span className="text-xs font-medium text-[#435368]">
                            · {promo.chain}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#435368] leading-relaxed">
                        {promo.description}
                      </p>
                    </div>
                  </div>

                  {appliesToday && (
                    <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#1E7E53]/10 text-[#1E7E53] px-2 py-0.5 text-[11px] font-bold">
                      <CheckCircle2 className="w-3 h-3" />
                      Hoy
                    </span>
                  )}
                </div>

                <div className="pt-2.5 border-t border-[#ECEBE6] flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3 text-[#435368]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {daysText}
                    </span>
                    {promo.max_cap_ars && (
                      <span className="price-tabular font-medium">
                        Tope {formatArs(promo.max_cap_ars)}
                      </span>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-0.5 font-bold ${
                      isSelected ? "text-[#FF7A12]" : "text-[#263447]"
                    }`}
                  >
                    {isSelected ? "Activa" : "Aplicar"}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
