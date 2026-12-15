"use client";

import { useState } from "react";
import { Camera, Upload, X, ShieldCheck } from "lucide-react";
import type { NearbyStore, OfferCategory, PromoType } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { stripExifAndCompress } from "@/lib/image-utils";

interface CazarOfertaModalProps {
  open: boolean;
  onClose: () => void;
  stores: NearbyStore[];
  userId: string;
  onPublished: () => void;
}

const CATEGORY_OPTIONS: { value: OfferCategory; label: string }[] = [
  { value: "lacteos", label: "Lácteos" },
  { value: "panificados", label: "Panificados" },
  { value: "carnes", label: "Carnes y huevos" },
  { value: "verduleria", label: "Verdulería" },
  { value: "almacen", label: "Almacén" },
  { value: "bebidas", label: "Bebidas" },
  { value: "limpieza", label: "Limpieza" },
  { value: "perfumeria", label: "Perfumería" },
  { value: "otros", label: "Otros" },
];

const PROMO_OPTIONS: { value: PromoType; label: string }[] = [
  { value: "descuento_directo", label: "Precio oferta directo" },
  { value: "2x1", label: "2x1 (llevás 2, pagás 1)" },
  { value: "3x2", label: "3x2 (llevás 3, pagás 2)" },
  { value: "2da_unidad", label: "2da unidad con descuento" },
  { value: "liquidacion", label: "Liquidación / Vencimiento próximo" },
];

export function CazarOfertaModal({
  open,
  onClose,
  stores,
  userId,
  onPublished,
}: CazarOfertaModalProps) {
  const [selectedStoreId, setSelectedStoreId] = useState<string>(stores[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState<OfferCategory>("lacteos");
  const [promoType, setPromoType] = useState<PromoType>("descuento_directo");
  const [offerPrice, setOfferPrice] = useState("");
  const [regularPrice, setRegularPrice] = useState("");
  const [unitLabel, setUnitLabel] = useState("unidad");

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const activeStore =
    stores.find((s) => s.id === selectedStoreId) ?? stores[0] ?? null;

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeStore) {
      setErrorMsg("No hay comercios detectados en esta zona todavía.");
      return;
    }

    const numericOffer = Number(offerPrice);
    const numericRegular = regularPrice ? Number(regularPrice) : null;
    if (!Number.isFinite(numericOffer) || numericOffer <= 0) {
      setErrorMsg("Ingresá un precio de oferta válido.");
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    try {
      let uploadedPath: string | null = null;

      if (photoFile) {
        // Limpiamos metadatos EXIF y comprimimos antes de subir
        const cleanBlob = await stripExifAndCompress(photoFile);
        const supabase = createClient();
        const fileName = `${userId}/${Date.now()}.webp`;
        const { error: uploadErr } = await supabase.storage
          .from("offer-images")
          .upload(fileName, cleanBlob, {
            contentType: "image/webp",
            upsert: false,
          });
        if (uploadErr) {
          throw new Error("No pudimos subir la foto. Probá con una imagen más liviana.");
        }
        uploadedPath = fileName;
      }

      const res = await fetch("/api/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          store: {
            id: activeStore.id,
            osm_id: activeStore.osm_id,
            name: activeStore.name,
            chain: activeStore.chain,
            address: activeStore.address,
            city: activeStore.city,
            province: activeStore.province,
            lat: activeStore.lat,
            lng: activeStore.lng,
          },
          title: title.trim(),
          brand: brand.trim() || null,
          category,
          promo_type: promoType,
          offer_price_ars: numericOffer,
          regular_price_ars: numericRegular,
          unit_label: unitLabel.trim() || "unidad",
          image_path: uploadedPath,
        }),
      });

      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(payload.error ?? "Error al publicar la oferta");
      }

      setTitle("");
      setBrand("");
      setOfferPrice("");
      setRegularPrice("");
      setPhotoFile(null);
      setPhotoPreview(null);
      onPublished();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error inesperado al publicar.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#263447]/55 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-lg bg-[#ECEBE6] rounded-t-[28px] sm:rounded-3xl px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] border border-[#DAD7CE] space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="w-10 h-1 rounded-full bg-[#DAD7CE] mx-auto sm:hidden" />
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#263447]">Cazar oferta</h2>
            <p className="text-xs text-[#435368]">
              Compartí un precio real de góndola con tu barrio.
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

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Foto opcional con cámara */}
          <div>
            <label className="block text-xs font-semibold text-[#263447] mb-1">
              Foto del cartel o producto (opcional)
            </label>
            <label className="flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#DAD7CE] bg-[#FFFFFF] p-4 cursor-pointer hover:border-[#FF7A12] transition-colors">
              {photoPreview ? (
                <div className="flex items-center gap-3 w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoPreview}
                    alt="Vista previa"
                    className="w-16 h-16 object-cover rounded-xl border border-[#DAD7CE]"
                  />
                  <div className="text-xs text-[#263447]">
                    <p className="font-semibold">Foto lista para subir</p>
                    <p className="text-[#435368] inline-flex items-center gap-1 mt-0.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#1E7E53]" />
                      Se limpia ubicación/EXIF antes de enviar
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#263447]">
                    <Camera className="w-4 h-4 text-[#FF7A12]" />
                    <span>Sacar foto o elegir de galería</span>
                  </div>
                  <p className="text-[11px] text-[#435368]">
                    Comprimida automáticamente para ahorrar datos
                  </p>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#263447] mb-1">
              Comercio / Supermercado
            </label>
            <select
              value={activeStore?.id ?? ""}
              onChange={(e) => setSelectedStoreId(e.target.value)}
              className="w-full rounded-xl bg-[#FFFFFF] border border-[#DAD7CE] px-3 py-2.5 text-sm text-[#263447] outline-none focus:ring-2 focus:ring-[#FF7A12]"
            >
              {stores.length === 0 ? (
                <option value="">No hay comercios detectados en este radio</option>
              ) : (
                stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.address ? ` — ${s.address}` : ""}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#263447] mb-1">
              Producto y presentación
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Leche entera La Serenísima 1 L"
              className="w-full rounded-xl bg-[#FFFFFF] border border-[#DAD7CE] px-3 py-2.5 text-sm text-[#263447] outline-none focus:ring-2 focus:ring-[#FF7A12]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#263447] mb-1">
                Categoría
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as OfferCategory)}
                className="w-full rounded-xl bg-[#FFFFFF] border border-[#DAD7CE] px-3 py-2.5 text-sm text-[#263447] outline-none"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#263447] mb-1">
                Tipo de promo
              </label>
              <select
                value={promoType}
                onChange={(e) => setPromoType(e.target.value as PromoType)}
                className="w-full rounded-xl bg-[#FFFFFF] border border-[#DAD7CE] px-3 py-2.5 text-sm text-[#263447] outline-none"
              >
                {PROMO_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold text-[#263447] mb-1">
                Precio oferta ($)
              </label>
              <input
                type="number"
                required
                min={1}
                step="any"
                value={offerPrice}
                onChange={(e) => setOfferPrice(e.target.value)}
                placeholder="1390"
                className="w-full rounded-xl bg-[#FFFFFF] border border-[#DAD7CE] px-3 py-2.5 text-sm text-[#263447] price-tabular outline-none focus:ring-2 focus:ring-[#FF7A12]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#263447] mb-1">
                Antes (opcional)
              </label>
              <input
                type="number"
                min={1}
                step="any"
                value={regularPrice}
                onChange={(e) => setRegularPrice(e.target.value)}
                placeholder="1950"
                className="w-full rounded-xl bg-[#FFFFFF] border border-[#DAD7CE] px-3 py-2.5 text-sm text-[#263447] price-tabular outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#263447] mb-1">
                Unidad
              </label>
              <input
                type="text"
                value={unitLabel}
                onChange={(e) => setUnitLabel(e.target.value)}
                placeholder="L, kg, un"
                className="w-full rounded-xl bg-[#FFFFFF] border border-[#DAD7CE] px-3 py-2.5 text-sm text-[#263447] outline-none"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || stores.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF7A12] hover:bg-[#E86804] text-white font-bold py-3 text-sm transition-colors disabled:opacity-60"
          >
            <Upload className="w-4 h-4" />
            <span>{submitting ? "Publicando oferta..." : "Publicar oferta ahora"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
