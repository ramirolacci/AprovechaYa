"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { NearbyOffer, NearbyStore } from "@/types/database";
import { formatDistance } from "@/lib/pricing";

interface StoreMapProps {
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  stores: NearbyStore[];
  offers: NearbyOffer[];
}

export function StoreMap({
  centerLat,
  centerLng,
  radiusMeters,
  stores,
  offers,
}: StoreMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [centerLat, centerLng],
      zoom: 14,
      zoomControl: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: "bottomright" }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // Solo inicializamos el mapa una vez al montar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    map.setView([centerLat, centerLng], radiusMeters <= 1000 ? 15 : radiusMeters <= 2500 ? 14 : 13);
    layerGroup.clearLayers();

    // Radio de búsqueda
    L.circle([centerLat, centerLng], {
      radius: radiusMeters,
      color: "#263447",
      weight: 1.5,
      opacity: 0.4,
      fillColor: "#263447",
      fillOpacity: 0.06,
    }).addTo(layerGroup);

    // Pin del usuario
    L.circleMarker([centerLat, centerLng], {
      radius: 8,
      color: "#FFFFFF",
      weight: 3,
      fillColor: "#263447",
      fillOpacity: 1,
    })
      .bindPopup("<strong>Tu ubicación actual</strong>")
      .addTo(layerGroup);

    const offersByStore = new Map<string, number>();
    for (const offer of offers) {
      offersByStore.set(offer.store_id, (offersByStore.get(offer.store_id) ?? 0) + 1);
    }

    for (const store of stores) {
      const activeCount = offersByStore.get(store.id) ?? 0;
      const hasOffers = activeCount > 0;

      const marker = L.circleMarker([store.lat, store.lng], {
        radius: hasOffers ? 9 : 7,
        color: "#FFFFFF",
        weight: 2,
        fillColor: hasOffers ? "#FF7A12" : "#263447",
        fillOpacity: 0.95,
      });

      const addressHtml = store.address
        ? `<div style="color:#435368;font-size:12px;margin-top:2px;">${store.address}</div>`
        : "";
      const offerBadge = hasOffers
        ? `<div style="margin-top:6px;display:inline-block;background:#FF7A12;color:#fff;font-weight:700;font-size:11px;padding:2px 8px;border-radius:999px;">${activeCount} oferta${activeCount > 1 ? "s" : ""} activa${activeCount > 1 ? "s" : ""}</div>`
        : `<div style="margin-top:4px;color:#435368;font-size:11px;">Comercio detectado · ${formatDistance(store.distance_meters)}</div>`;

      marker.bindPopup(
        `<div style="font-family:system-ui,sans-serif;min-width:160px;">
          <div style="font-weight:700;color:#263447;font-size:13px;">${store.name}</div>
          ${addressHtml}
          ${offerBadge}
        </div>`
      );

      marker.addTo(layerGroup);
    }
  }, [centerLat, centerLng, radiusMeters, stores, offers]);

  return (
    <div className="relative w-full h-[360px] rounded-2xl overflow-hidden border border-[#DAD7CE] bg-[#FFFFFF]">
      <div ref={containerRef} className="w-full h-full z-0" />
      <div className="absolute top-3 left-3 z-10 bg-[#FFFFFF]/95 backdrop-blur-xs border border-[#DAD7CE] rounded-xl px-3 py-1.5 text-[11px] font-medium text-[#263447] flex items-center gap-3 shadow-xs">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FF7A12] inline-block" />
          Con ofertas
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#263447] inline-block" />
          Comercios ({stores.length})
        </span>
      </div>
    </div>
  );
}
