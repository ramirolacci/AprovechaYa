"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  FileText,
  LogOut,
  MapPin,
  Shield,
  Tag,
  ThumbsUp,
  User,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface CuentaViewProps {
  user: { id: string; email?: string } | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onOpenLocation: () => void;
  currentLocationLabel: string;
  favoriteCount: number;
}

interface UserStats {
  offersCount: number;
  confirmationsCount: number;
}

export function CuentaView({
  user,
  onOpenAuth,
  onSignOut,
  onOpenLocation,
  currentLocationLabel,
  favoriteCount,
}: CuentaViewProps) {
  const [stats, setStats] = useState<UserStats | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    async function loadUserStats() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("offers")
        .select("id, upvotes")
        .eq("created_by", user!.id);

      if (!cancelled && !error && data) {
        const offersCount = data.length;
        const confirmationsCount = data.reduce(
          (acc, row) => acc + (typeof row.upvotes === "number" ? row.upvotes : 0),
          0
        );
        setStats({ offersCount, confirmationsCount });
      }
    }

    void loadUserStats();
    return () => {
      cancelled = true;
    };
  }, [user]);

  return (
    <div className="space-y-5">
      {/* Tarjeta de perfil sin borde duro */}
      <div className="bg-[#FFFFFF] rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-[#263447] text-[#ECEBE6] flex items-center justify-center shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-[#263447] truncate">
              {user ? user.email ?? "Usuario verificado" : "Modo invitado"}
            </h2>
            <p className="text-xs text-[#435368]">
              {user
                ? "Podés publicar ofertas y confirmar precios del barrio."
                : "Ingresá para publicar ofertas y confirmar precios."}
            </p>
          </div>
        </div>

        {/* Resumen real de aportes del usuario cuando está logueado */}
        {user && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="rounded-xl bg-[#ECEBE6]/65 px-3 py-2.5 flex items-center gap-2.5">
              <Tag className="w-4 h-4 text-[#FF7A12] shrink-0" />
              <div>
                <p className="text-sm font-bold text-[#263447] price-tabular leading-none">
                  {stats ? stats.offersCount : "—"}
                </p>
                <p className="text-[11px] text-[#435368] mt-0.5">
                  Ofertas subidas
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#ECEBE6]/65 px-3 py-2.5 flex items-center gap-2.5">
              <ThumbsUp className="w-4 h-4 text-[#1E7E53] shrink-0" />
              <div>
                <p className="text-sm font-bold text-[#263447] price-tabular leading-none">
                  {stats ? stats.confirmationsCount : "—"}
                </p>
                <p className="text-[11px] text-[#435368] mt-0.5">
                  Confirmaciones
                </p>
              </div>
            </div>
          </div>
        )}

        {user ? (
          <button
            type="button"
            onClick={onSignOut}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#ECEBE6] hover:bg-[#DAD7CE] text-[#263447] py-2.5 text-xs font-bold active:scale-[0.98] transition-all"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="w-full rounded-xl bg-[#FF7A12] hover:bg-[#E86804] text-white py-3 text-sm font-bold active:scale-[0.98] transition-all"
          >
            Iniciar sesión o registrarme
          </button>
        )}
      </div>

      {/* Preferencias */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold text-[#435368] uppercase tracking-wider px-1">
          Preferencias
        </p>
        <div className="bg-[#FFFFFF] rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={onOpenLocation}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#ECEBE6]/40 active:bg-[#ECEBE6]/70 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <MapPin className="w-5 h-5 text-[#FF7A12] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#263447]">
                  Ubicación y zonas favoritas
                </p>
                <p className="text-xs text-[#435368] truncate">
                  {currentLocationLabel} · {favoriteCount} guardada
                  {favoriteCount === 1 ? "" : "s"}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#435368] shrink-0" />
          </button>
        </div>
      </div>

      {/* Información legal */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold text-[#435368] uppercase tracking-wider px-1">
          Información legal
        </p>
        <div className="bg-[#FFFFFF] rounded-2xl divide-y divide-[#ECEBE6] overflow-hidden">
          <Link
            href="/privacidad"
            className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#ECEBE6]/40 active:bg-[#ECEBE6]/70 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-[#263447]" />
              <span className="text-sm font-semibold text-[#263447]">
                Política de privacidad
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-[#435368]" />
          </Link>

          <Link
            href="/terminos"
            className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#ECEBE6]/40 active:bg-[#ECEBE6]/70 transition-colors"
          >
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-[#263447]" />
              <span className="text-sm font-semibold text-[#263447]">
                Términos de uso
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-[#435368]" />
          </Link>
        </div>
      </div>

      <p className="text-center text-[11px] text-[#435368]/80 pt-1">
        AprovechaYa · Versión 1.0.0
      </p>
    </div>
  );
}
