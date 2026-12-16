import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const requestSchema = z.object({
  imageBase64: z.string().min(50).max(2_800_000),
  mimeType: z.enum(["image/webp", "image/jpeg", "image/png"]).default("image/webp"),
});

const extractedSchema = z.object({
  title: z.string().min(2).max(140).optional(),
  brand: z.string().max(80).nullable().optional(),
  category: z
    .enum([
      "lacteos",
      "panificados",
      "carnes",
      "verduleria",
      "almacen",
      "bebidas",
      "limpieza",
      "perfumeria",
      "otros",
    ])
    .optional(),
  promo_type: z
    .enum([
      "descuento_directo",
      "2x1",
      "3x2",
      "2da_unidad",
      "precio_cuidados",
      "liquidacion",
    ])
    .optional(),
  offer_price_ars: z.number().positive().nullable().optional(),
  regular_price_ars: z.number().positive().nullable().optional(),
  unit_label: z.string().max(30).optional(),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) {
    return NextResponse.json({ available: false });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Imagen inválida" }, { status: 400 });
  }

  try {
    const prompt = `Analizá este cartel o producto de supermercado en Argentina.
Devolvé ÚNICAMENTE un JSON válido con:
- title: nombre claro del producto y presentación (ej. "Leche entera La Serenísima 1 L")
- brand: marca o null
- category: una de ["lacteos","panificados","carnes","verduleria","almacen","bebidas","limpieza","perfumeria","otros"]
- promo_type: una de ["descuento_directo","2x1","3x2","2da_unidad","precio_cuidados","liquidacion"]
- offer_price_ars: número del precio de oferta en pesos argentinos o null
- regular_price_ars: número del precio anterior sin descuento o null
- unit_label: ej. "1 L", "500 g", "unidad"`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: parsed.data.mimeType,
                    data: parsed.data.imageBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.1,
          },
        }),
      }
    );

    if (!res.ok) {
      return NextResponse.json({ available: true, extracted: null });
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return NextResponse.json({ available: true, extracted: null });
    }

    const candidate = extractedSchema.safeParse(JSON.parse(rawText));
    if (!candidate.success) {
      return NextResponse.json({ available: true, extracted: null });
    }

    return NextResponse.json({ available: true, extracted: candidate.data });
  } catch {
    return NextResponse.json({ available: true, extracted: null });
  }
}
