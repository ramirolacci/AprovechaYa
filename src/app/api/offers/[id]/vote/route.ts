import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const voteSchema = z.object({
  vote: z.union([z.literal(1), z.literal(-1)]),
});

const uuidSchema = z.string().uuid();

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: offerId } = await context.params;
  if (!uuidSchema.safeParse(offerId).success) {
    return NextResponse.json({ error: "ID de oferta inválido" }, { status: 400 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = voteSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Voto inválido" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Iniciá sesión para validar ofertas" },
      { status: 401 }
    );
  }

  const { error: upsertErr } = await supabase.from("offer_votes").upsert(
    {
      offer_id: offerId,
      user_id: user.id,
      vote: parsed.data.vote,
    },
    { onConflict: "offer_id,user_id" }
  );

  if (upsertErr) {
    return NextResponse.json(
      { error: "No pudimos registrar tu voto" },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
