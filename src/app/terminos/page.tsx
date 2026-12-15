import Link from "next/link";
import { ChevronLeft, FileText } from "lucide-react";

export default function TerminosPage() {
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
          <h1 className="text-sm font-bold tracking-tight">Términos de uso</h1>
          <span className="w-12" aria-hidden="true" />
        </div>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-5 space-y-3">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#263447]/8 flex items-center justify-center">
              <FileText className="w-5 h-5 text-[#FF7A12]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#263447]">Términos de Uso</h2>
              <p className="text-xs text-[#435368]">Condiciones simples y claras</p>
            </div>
          </div>

          <ul className="space-y-3 text-sm text-[#435368] leading-relaxed">
            <li className="bg-[#ECEBE6]/45 rounded-xl p-3.5">
              <strong className="block text-xs uppercase tracking-wide text-[#263447] mb-1">
                Carácter informativo
              </strong>
              Las ofertas y precios mostrados provienen de aportes comunitarios y datos
              públicos de comercios. Pueden variar en caja o agotarse sin previo aviso.
            </li>
            <li className="bg-[#ECEBE6]/45 rounded-xl p-3.5">
              <strong className="block text-xs uppercase tracking-wide text-[#263447] mb-1">
                Uso responsable
              </strong>
              Está prohibido publicar precios falsos, contenido ofensivo o realizar envíos
              automatizados. Las ofertas con reportes negativos reiterados se ocultan solas.
            </li>
            <li className="bg-[#ECEBE6]/45 rounded-xl p-3.5">
              <strong className="block text-xs uppercase tracking-wide text-[#263447] mb-1">
                Descuentos bancarios
              </strong>
              Los topes y días de vigencia de billeteras virtuales dependen de las
              condiciones vigentes de cada entidad.
            </li>
          </ul>
        </div>
      </main>
    </div>
  );
}
