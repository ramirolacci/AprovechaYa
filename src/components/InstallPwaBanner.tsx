"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "aprovechaya_pwa_banner_dismissed_v1";

function emptySubscribe() {
  return () => {};
}

function getIosHintSnapshot(): boolean {
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    // @ts-expect-error Safari iOS standalone flag
    Boolean(window.navigator.standalone);
  if (isStandalone) return false;

  try {
    if (window.localStorage.getItem(DISMISS_KEY) === "1") return false;
  } catch {
    // Continuar
  }

  const ua = window.navigator.userAgent.toLowerCase();
  const isIos = /iphone|ipad|ipod/.test(ua);
  const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);
  return isIos && isSafari;
}

export function InstallPwaBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const showIosHint = useSyncExternalStore(
    emptySubscribe,
    getIosHintSnapshot,
    () => false
  );

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // @ts-expect-error Safari iOS standalone flag
      Boolean(window.navigator.standalone);
    if (isStandalone) return;

    try {
      if (window.localStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      // Continuar
    }

    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  function handleDismiss() {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignorar
    }
  }

  async function handleInstallClick() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDismissed(true);
    }
    setDeferredPrompt(null);
  }

  if (dismissed || (!deferredPrompt && !showIosHint)) return null;

  return (
    <div className="bg-[#263447] text-[#ECEBE6] rounded-2xl p-3.5 flex items-center justify-between gap-3 border border-[#263447]">
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-xs font-bold text-[#ECEBE6]">
          Agregá AprovechaYa a tu pantalla
        </p>
        {showIosHint ? (
          <p className="text-[11px] text-[#ECEBE6]/80 flex items-center gap-1 flex-wrap">
            <span>Tocá</span>
            <Share className="w-3.5 h-3.5 text-[#FF7A12] inline" />
            <span>y elegí &ldquo;Agregar a inicio&rdquo;.</span>
          </p>
        ) : (
          <p className="text-[11px] text-[#ECEBE6]/80">
            Acceso en 1 toque y consulta sin señal dentro del súper.
          </p>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstallClick}
            className="inline-flex items-center gap-1 rounded-xl bg-[#FF7A12] hover:bg-[#E86804] text-white px-3 py-1.5 text-xs font-bold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Instalar
          </button>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Ocultar aviso de instalación"
          className="p-1.5 rounded-lg text-[#ECEBE6]/70 hover:text-[#ECEBE6]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
