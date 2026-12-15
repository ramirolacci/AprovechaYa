"use client";

import Link from "next/link";
import {
  ChevronRight,
  FileText,
  LogIn,
  LogOut,
  MapPin,
  Shield,
  User,
} from "lucide-react";

interface CuentaViewProps {
  user: { id: string; email?: string } | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onOpenLocation: () => void;
  currentLocationLabel: string;
  favoriteCount: number;
}

export function CuentaView({
  user,
  onOpenAuth,
  onSignOut,
  onOpenLocation,
  currentLocationLabel,
  favoriteCount,
}: CuentaViewProps) {
  return (
    <div className="space-y-4">
      {/* Tarjeta de sesión */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] p-4 space-y-3">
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
                ? "Podés publicar ofertas y validar precios del barrio."
                : "Ingresá para publicar ofertas y confirmar precios."}
            </p>
          </div>
        </div>

        {user ? (
          <button
            type="button"
            onClick={onSignOut}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#ECEBE6] hover:bg-[#DAD7CE] text-[#263447] py-2.5 text-xs font-bold transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF7A12] hover:bg-[#E86804] text-white py-2.5 text-xs font-bold transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Ingresar o crear cuenta
          </button>
        )}
      </div>

      {/* Zonas */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] divide-y divide-[#ECEBE6]">
        <button
          type="button"
          onClick={onOpenLocation}
          className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-[#ECEBE6]/40 transition-colors rounded-2xl"
        >
          <div className="flex items-center gap-3 min-w-0">
            <MapPin className="w-5 h-5 text-[#FF7A12] shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#263447]">
                Ubicación y zonas favoritas
              </p>
              <p className="text-xs text-[#435368] truncate">
                Actual: {currentLocationLabel} · {favoriteCount} guardada
                {favoriteCount === 1 ? "" : "s"}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#435368] shrink-0" />
        </button>
      </div>

      {/* Legal e Información (ubicación estándar en apps móviles) */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] divide-y divide-[#ECEBE6]">
        <Link
          href="/privacidad"
          className="p-4 flex items-center justify-between gap-3 hover:bg-[#ECEBE6]/40 transition-colors rounded-t-2xl"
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
          className="p-4 flex items-center justify-between gap-3 hover:bg-[#ECEBE6]/40 transition-colors rounded-b-2xl"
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

      <p className="text-center text-[11px] text-[#435368]">
        AprovechaYa · Hecha para cuidar el bolsillo
      </p>
    </div>
  );
}
