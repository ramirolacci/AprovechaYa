"use client";

import { useState } from "react";
import { Mail, Lock, X, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register" | "magic">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [magicSent, setMagicSent] = useState(false);

  if (!open) return null;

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
        setMagicSent(true);
      } else if (mode === "register") {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        onSuccess();
        onClose();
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
    <div className="fixed inset-0 z-50 bg-[#263447]/55 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-[#ECEBE6] rounded-t-[28px] sm:rounded-3xl px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] border border-[#DAD7CE] space-y-4">
        <div className="w-10 h-1 rounded-full bg-[#DAD7CE] mx-auto sm:hidden" />
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#263447]">
              {mode === "register"
                ? "Crear cuenta"
                : mode === "magic"
                ? "Entrar con link al correo"
                : "Ingresar a AprovechaYa"}
            </h2>
            <p className="text-xs text-[#435368]">
              Para publicar ofertas y validar precios del barrio.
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

        {magicSent ? (
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] p-4 space-y-2 text-center">
            <CheckCircle2 className="w-8 h-8 text-[#1E7E53] mx-auto" />
            <p className="text-sm font-bold text-[#263447]">¡Revisá tu correo!</p>
            <p className="text-xs text-[#435368]">
              Te enviamos un enlace directo a <strong>{email}</strong> para entrar sin contraseña.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 w-full rounded-xl bg-[#263447] text-[#ECEBE6] py-2.5 text-sm font-semibold"
            >
              Cerrar
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#263447] mb-1">
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#435368] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@email.com"
                  className="w-full rounded-xl bg-[#FFFFFF] border border-[#DAD7CE] pl-9 pr-3 py-2.5 text-sm text-[#263447] outline-none focus:ring-2 focus:ring-[#FF7A12]"
                />
              </div>
            </div>

            {mode !== "magic" && (
              <div>
                <label className="block text-xs font-semibold text-[#263447] mb-1">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#435368] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#DAD7CE] pl-9 pr-3 py-2.5 text-sm text-[#263447] outline-none focus:ring-2 focus:ring-[#FF7A12]"
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#FF7A12] hover:bg-[#E86804] text-white font-bold py-3 text-sm transition-colors disabled:opacity-60"
            >
              {loading
                ? "Procesando..."
                : mode === "register"
                ? "Crear cuenta"
                : mode === "magic"
                ? "Enviar link de acceso"
                : "Ingresar"}
            </button>

            <div className="flex items-center justify-between text-xs pt-1 text-[#435368]">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setMode(mode === "login" ? "register" : "login");
                }}
                className="font-semibold text-[#263447] underline"
              >
                {mode === "login" ? "No tengo cuenta" : "Ya tengo cuenta"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setMode(mode === "magic" ? "login" : "magic");
                }}
                className="font-semibold text-[#263447] underline"
              >
                {mode === "magic" ? "Usar contraseña" : "Entrar sin contraseña"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
