import { BrandLogo } from "./BrandLogo";

interface RadarLoaderProps {
  label?: string;
  sublabel?: string;
  compact?: boolean;
}

export function RadarLoader({
  label = "Buscando ofertas cerca tuyo",
  sublabel,
  compact = false,
}: RadarLoaderProps) {
  return (
    <div
      className={`flex-1 flex flex-col items-center justify-center text-center ${
        compact ? "min-h-[42dvh] gap-3.5" : "min-h-[46dvh] gap-4"
      }`}
    >
      <div className="relative w-16 h-16 flex items-center justify-center">
        {/* Aro giratorio sutil con los 3 colores de la app */}
        <span
          className="absolute inset-0 rounded-full border-[3px] border-[#DAD7CE] border-t-[#FF7A12] border-r-[#263447] animate-spin"
          aria-hidden="true"
        />
        <BrandLogo size={38} className="rounded-xl shadow-xs" />
      </div>

      <div className="space-y-0.5">
        <p className="text-sm font-semibold text-[#263447]">{label}</p>
        {sublabel && <p className="text-xs text-[#435368]">{sublabel}</p>}
      </div>
    </div>
  );
}
