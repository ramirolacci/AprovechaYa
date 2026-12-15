import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PrivacidadPage() {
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

        <h1 className="text-xl font-bold">Política de Privacidad</h1>
        <p className="text-sm text-[#435368] leading-relaxed">
          En <strong>AprovechaYa</strong> cuidamos tu privacidad desde el diseño:
        </p>

        <ul className="space-y-2.5 text-sm text-[#435368] list-disc pl-5 leading-relaxed">
          <li>
            <strong className="text-[#263447]">Ubicación sin historial:</strong> Usamos tus
            coordenadas únicamente en el momento de la consulta para mostrarte comercios y
            ofertas cercanas. No almacenamos tu historial de recorridos ni ubicación en
            segundo plano.
          </li>
          <li>
            <strong className="text-[#263447]">Fotos limpias (sin EXIF):</strong> Las
            imágenes de carteles que subís se procesan y recomprimen en tu dispositivo
            antes de enviarse para eliminar metadatos EXIF (modelo de teléfono, fecha
            interna y coordenadas ocultas).
          </li>
          <li>
            <strong className="text-[#263447]">Datos de cuenta:</strong> Si creás una
            cuenta, solo usamos tu correo para autenticarte, proteger las publicaciones
            contra spam y asociar tus aportes comunitarios.
          </li>
        </ul>
      </div>
    </main>
  );
}
