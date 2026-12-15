interface BrandLogoProps {
  size?: number;
  animated?: boolean;
  className?: string;
}

/**
 * Logo original de AprovechaYa: pin de ubicación con tienda/supermercado en el centro.
 * Paleta Opción 2: Basalt Blue (#263447), Glacier Porcelain (#ECEBE6) y Saffron Pop (#FF7A12).
 */
export function BrandLogo({
  size = 32,
  animated = false,
  className = "",
}: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${animated ? "animate-pulse" : ""} ${className}`}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#263447" />
      {/* Pin de ubicación */}
      <path
        d="M32 10C21 10 12 19 12 30C12 42 26.5 52 30.5 54.6C31.4 55.2 32.6 55.2 33.5 54.6C37.5 52 52 42 52 30C52 19 43 10 32 10Z"
        fill="#ECEBE6"
      />
      {/* Toldo de tienda / supermercado */}
      <path
        d="M22 25.5L24.5 20H39.5L42 25.5C42 26.6 41.1 27.5 40 27.5H24C22.9 27.5 22 26.6 22 25.5Z"
        fill="#FF7A12"
      />
      {/* Fachada de la tienda */}
      <path
        d="M24.5 27.5H39.5V36C39.5 36.8 38.8 37.5 38 37.5H26C25.2 37.5 24.5 36.8 24.5 36V27.5Z"
        fill="#263447"
      />
      {/* Puerta */}
      <rect x="29.5" y="30.5" width="5" height="7" rx="1" fill="#ECEBE6" />
    </svg>
  );
}
