import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { syncPublicCatalogs } from "@/lib/catalog-sync";

export async function POST(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET no configurado en el servidor" },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization");
  const headerSecret = request.headers.get("x-cron-secret");
  const provided =
    authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : headerSecret;

  if (provided !== cronSecret) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      { error: "Faltan credenciales de servicio de Supabase" },
      { status: 503 }
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  // 1. Expirar automáticamente ofertas vencidas
  const nowIso = new Date().toISOString();
  const { data: expiredRows, error: expireErr } = await supabaseAdmin
    .from("offers")
    .update({ status: "expired" })
    .eq("status", "active")
    .lte("expires_at", nowIso)
    .select("id");

  if (expireErr) {
    return NextResponse.json(
      { error: "Error expirando ofertas vencidas" },
      { status: 500 }
    );
  }

  // 2. Ingesta automática de ofertas vigentes desde catálogos públicos
  const catalogSync = await syncPublicCatalogs(supabaseAdmin);

  return NextResponse.json({
    ok: true,
    expiredCount: expiredRows?.length ?? 0,
    catalogSync,
    syncedAt: nowIso,
  });
}
