import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function TerminosPage() {
  return (
    <main className="min-h-screen bg-[#ECEBE6] text-[#263447] px-4 py-8">
      <div className="max-w-xl mx-auto bg-[#FFFFFF] rounded-2xl border border-[#DAD7CE] p-6 space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#263447] hover:text-[#FF7A12]"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a AprovechaYa
        </Link>

        <h1 className="text-xl font-bold">Términos de Uso</h1>
        <ul className="space-y-2.5 text-sm text-[#435368] list-disc pl-5 leading-relaxed">
          <li>
            <strong className="text-[#263447]">Carácter informativo:</strong> Las ofertas
            y precios mostrados provienen de aportes comunitarios y datos públicos de
            comercios. Pueden variar en caja o agotarse sin previo aviso.
          </li>
          <li>
            <strong className="text-[#263447]">Uso responsable:</strong> Está prohibido
            publicar precios falsos, contenido ofensivo o realizar envíos automatizados.
            Las ofertas con reportes negativos reiterados se ocultan automáticamente.
          </li>
          <li>
            <strong className="text-[#263447]">Descuentos bancarios:</strong> Los topes y
            días de vigencia de billeteras virtuales dependen de las condiciones vigentes
            de cada entidad.
          </li>
        </ul>
      </div>
    </main>
  );
}
