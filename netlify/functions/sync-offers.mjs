// Netlify Scheduled Function: corre cada 6 horas para expirar ofertas vencidas
// y mantener el catálogo actualizado.
export default async function handler() {
  const siteUrl = process.env.URL || process.env.DEPLOY_PRIME_URL;
  const cronSecret = process.env.CRON_SECRET;

  if (!siteUrl || !cronSecret) {
    return new Response("Cron skipped: missing URL or CRON_SECRET", { status: 200 });
  }

  const res = await fetch(`${siteUrl}/api/cron/sync-offers`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cronSecret}`,
    },
  });

  return new Response(`Sync status: ${res.status}`, { status: res.status });
}

export const config = {
  schedule: "0 */6 * * *",
};
