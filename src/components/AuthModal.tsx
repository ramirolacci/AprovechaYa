"use client";

import { useState } from "react";
import { CheckCircle2, Eye, EyeOff, Lock, Mail, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BottomSheet } from "./BottomSheet";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register" | "magic">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState<"magic" | "register" | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const supabase = createClient();

      if (mode === "magic") {
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw error;
        setSentNotice("magic");
      } else if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw error;
        if (data.session) {
          onSuccess();
          onClose();
        } else {
          setSentNotice("register");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        onSuccess();
        onClose();
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "No pudimos iniciar sesión. Revisá tus datos.";
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <BottomSheet open={open} onClose={onClose} maxWidthClass="sm:max-w-md">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#263447]">
              {mode === "register"
                ? "Crear cuenta"
                : mode === "magic"
                ? "Acceso rápido por correo"
                : "Iniciar sesión"}
            </h2>
            <p className="text-xs text-[#435368]">
              Publicá ofertas y confirmá precios del barrio.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-full hover:bg-[#DAD7CE]/60 text-[#263447]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented control nativo (sin links subrayados estilo web) */}
        {!sentNotice && (
          <div className="grid grid-cols-2 rounded-2xl bg-[#E2E0D9] p-1">
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setMode("login");
              }}
              className={`rounded-xl py-2 text-xs font-bold transition-all ${
                mode === "login"
                  ? "bg-[#FFFFFF] text-[#263447] shadow-xs"
                  : "text-[#435368]"
              }`}
            >
              Ya tengo cuenta
            </button>
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setMode("register");
              }}
              className={`rounded-xl py-2 text-xs font-bold transition-all ${
                mode === "register"
                  ? "bg-[#FFFFFF] text-[#263447] shadow-xs"
                  : "text-[#435368]"
              }`}
            >
              Crear cuenta
            </button>
          </div>
        )}

        {sentNotice ? (
          <div className="bg-[#FFFFFF] rounded-2xl p-5 space-y-2.5 text-center">
            <CheckCircle2 className="w-9 h-9 text-[#1E7E53] mx-auto" />
            <p className="text-sm font-bold text-[#263447]">
              {sentNotice === "register"
                ? "¡Revisá tu correo para confirmar!"
                : "¡Revisá tu correo!"}
            </p>
            <p className="text-xs text-[#435368] leading-relaxed">
              {sentNotice === "register" ? (
                <>
                  Te enviamos un enlace de verificación a <strong>{email}</strong>.
                  Confirmalo para activar tu cuenta y empezar a publicar ofertas.
                </>
              ) : (
                <>
                  Te enviamos un enlace directo a <strong>{email}</strong> para entrar sin
                  contraseña.
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => {
                setSentNotice(null);
                onClose();
              }}
              className="mt-2 w-full rounded-2xl bg-[#263447] text-[#ECEBE6] py-3 text-sm font-bold active:scale-[0.98] transition-all"
            >
              Listo
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative">
              <Mail className="w-4 h-4 text-[#435368] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Correo electrónico"
                className="w-full rounded-2xl bg-[#FFFFFF] pl-10 pr-4 py-3 text-sm text-[#263447] placeholder:text-[#435368]/60 outline-none focus:ring-2 focus:ring-[#FF7A12]/40"
              />
            </div>

            {mode !== "magic" && (
              <div className="relative">
                <Lock className="w-4 h-4 text-[#435368] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Contraseña (mín. 6 caracteres)"
                  className="w-full rounded-2xl bg-[#FFFFFF] pl-10 pr-11 py-3 text-sm text-[#263447] placeholder:text-[#435368]/60 outline-none focus:ring-2 focus:ring-[#FF7A12]/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#435368]"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            )}

            {errorMsg && (
              <p className="text-xs text-red-700 bg-red-50 rounded-xl px-3.5 py-2.5">
                {errorMsg}
              </p>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-2xl bg-[#FF7A12] hover:bg-[#E86804] text-white font-bold py-3.5 text-sm active:scale-[0.98] transition-all disabled:opacity-60"
              >
                {loading
                  ? "Procesando..."
                  : mode === "register"
                  ? "Crear cuenta"
                  : mode === "magic"
                  ? "Enviar link al correo"
                  : "Ingresar"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setMode(mode === "magic" ? "login" : "magic");
                }}
                className="w-full rounded-2xl bg-[#E2E0D9] hover:bg-[#DAD7CE] text-[#263447] font-semibold py-3 text-xs active:scale-[0.98] transition-all"
              >
                {mode === "magic"
                  ? "Prefiero usar contraseña"
                  : "Entrar sin contraseña (link por correo)"}
              </button>
            </div>
          </form>
        )}
      </div>
    </BottomSheet>
  );
}
