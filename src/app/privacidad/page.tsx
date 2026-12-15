import Link from "next/link";
import { ChevronLeft, Shield } from "lucide-react";

export default function PrivacidadPage() {
  return (
    <div className="min-h-screen bg-[#ECEBE6] text-[#263447] flex flex-col">
      <header className="bg-[#263447] text-[#ECEBE6] px-4 py-3.5 sticky top-0 z-20">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#ECEBE6] active:opacity-70"
          >
            <ChevronLeft className="w-4 h-4" />
            Volver
          </Link>
          <h1 className="text-sm font-bold tracking-tight">Privacidad</h1>
          <span className="w-12" aria-hidden="true" />
        </div>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-5 space-y-3">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#263447]/8 flex items-center justify-center">
              <Shield className="w-5 h-5 text-[#FF7A12]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#263447]">
                Política de Privacidad
              </h2>
              <p className="text-xs text-[#435368]">
                Cuidamos tus datos desde el diseño
              </p>
            </div>
          </div>

          <ul className="space-y-3 text-sm text-[#435368] leading-relaxed">
            <li className="bg-[#ECEBE6]/45 rounded-xl p-3.5">
              <strong className="block text-xs uppercase tracking-wide text-[#263447] mb-1">
                Ubicación sin historial
              </strong>
              Usamos tus coordenadas únicamente en el momento de la consulta para mostrarte
              comercios y ofertas cercanas. No guardamos tu historial de recorridos.
            </li>
            <li className="bg-[#ECEBE6]/45 rounded-xl p-3.5">
              <strong className="block text-xs uppercase tracking-wide text-[#263447] mb-1">
                Fotos limpias (sin EXIF)
              </strong>
              Las imágenes de carteles que subís se recomprimen en tu dispositivo antes de
              enviarse para eliminar metadatos EXIF (modelo de teléfono y GPS oculto).
            </li>
            <li className="bg-[#ECEBE6]/45 rounded-xl p-3.5">
              <strong className="block text-xs uppercase tracking-wide text-[#263447] mb-1">
                Datos de cuenta
              </strong>
              Solo usamos tu correo para autenticarte, evitar spam y asociar tus aportes
              comunitarios.
            </li>
          </ul>
        </div>
      </main>
    </div>
  );
}
