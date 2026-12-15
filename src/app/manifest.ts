import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AprovechaYa — Ofertas cerca tuyo",
    short_name: "AprovechaYa",
    description:
      "Encontrá ofertas reales de supermercados y comercios cerca de tu ubicación en tiempo real.",
    start_url: "/",
    display: "standalone",
    background_color: "#ECEBE6",
    theme_color: "#263447",
    orientation: "portrait",
    lang: "es-AR",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
