"use client";

import { Wallet, CheckCircle2, Calendar } from "lucide-react";
import type { BankPromo } from "@/types/database";

interface BilleterasViewProps {
  bankPromos: BankPromo[];
  selectedWallet: string;
  onSelectWallet: (walletName: string) => void;
}

const DAY_NAMES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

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
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] p-4 flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-[#263447]">
            Descuentos con billeteras y bancos
          </h2>
          <p className="text-xs text-[#435368] leading-relaxed">
            Elegí tu billetera para ver el precio final real en las ofertas del radar.
          </p>
        </div>
        <Wallet className="w-5 h-5 text-[#FF7A12] shrink-0" />
      </div>

      {sorted.length === 0 ? (
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] p-6 text-center text-xs text-[#435368]">
          Todavía no hay promociones bancarias cargadas.
        </div>
      ) : (
        <div className="space-y-2.5">
          {sorted.map((promo) => {
            const appliesToday = promo.valid_days.includes(today);
            const isSelected = selectedWallet === promo.wallet_name;
            const daysText =
              promo.valid_days.length === 7
                ? "Todos los días"
                : promo.valid_days.map((d) => DAY_NAMES[d]).join(", ");

            return (
              <div
                key={promo.id}
                className={`bg-[#FFFFFF] rounded-2xl border p-4 space-y-2.5 transition-colors ${
                  isSelected ? "border-[#FF7A12]" : "border-[#DAD7CE]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center rounded-md bg-[#263447] px-2 py-0.5 text-[11px] font-bold text-[#ECEBE6]">
                        {promo.discount_percent}% OFF
                      </span>
                      <span className="text-sm font-bold text-[#263447]">
                        {promo.wallet_name}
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

                  {appliesToday && (
                    <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#1E7E53]/10 text-[#1E7E53] px-2.5 py-1 text-[11px] font-bold">
                      <CheckCircle2 className="w-3 h-3" />
                      Hoy
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-[#ECEBE6] flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-[#435368]">
                    <Calendar className="w-3.5 h-3.5" />
                    {daysText}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      onSelectWallet(isSelected ? "none" : promo.wallet_name)
                    }
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isSelected
                        ? "bg-[#FF7A12] text-white"
                        : "bg-[#ECEBE6] text-[#263447] hover:bg-[#DAD7CE]"
                    }`}
                  >
                    {isSelected ? "Aplicada en radar" : "Usar en radar"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
