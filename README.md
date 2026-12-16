<div align="center">
  <img src="public/icon.svg" alt="AprovechaYa Logo" width="72" height="72" />
  <h1>AprovechaYa</h1>
  <p>
    <strong>Radar nacional de ofertas de supermercados y comercios de cercanía en tiempo real.</strong><br />
    Pensada para cuidar el bolsillo combinando ubicación, descuentos con billeteras virtuales y comunidad.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next-%23000.svg?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB" alt="React 19" />
    <img src="https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Supabase-%233ECF8E.svg?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase PostGIS" />
    <img src="https://img.shields.io/badge/PWA-Offline_Ready-FF7A12?style=flat-square" alt="PWA" />
  </p>
</div>

---

## Vista previa

<div align="center">
  <table align="center">
    <tr>
      <td align="center">
        <img src="public/Screenshots/iPhone1.png" alt="Radar de ofertas y ubicación" width="260" />
      </td>
      <td align="center">
        <img src="public/Screenshots/iPhone2.png" alt="Billeteras y descuentos del día" width="260" />
      </td>
    </tr>
    <tr>
      <td align="center">
        <img src="public/Screenshots/iPhone3.png" alt="Changuito Inteligente" width="260" />
      </td>
      <td align="center">
        <img src="public/Screenshots/iPhone4.png" alt="Cuenta y preferencias" width="260" />
      </td>
    </tr>
  </table>
</div>

---

## Funcionalidades principales

- **Radar geoespacial en toda Argentina:** Detecta automáticamente tu barrio/localidad por GPS (con *reverse geocoding*) o te permite buscar cualquier localidad del país.
- **Auto-descubrimiento de comercios:** Si abrís la app en una zona nueva, detecta supermercados y autoservicios cercanos mediante **OpenStreetMap (Overpass API)** y los muestra en lista y mapa interactivo (**Leaflet**).
- **Cruce con billeteras virtuales:** Agenda diaria y cálculo automático de precio final con **Cuenta DNI, MODO, Mercado Pago y Mi Carrefour**, respetando días de vigencia y topes de reintegro.
- **Changuito Inteligente:** Lista de productos esenciales que cruza tus ítems con las ofertas cercanas ordenadas por menor precio.
- **Cazar oferta con foto + IA (OCR):** Sacá foto al cartel de la góndola, se limpian los metadatos EXIF en el navegador, se comprime a WebP y (con `GEMINI_API_KEY`) autocompleta producto, precio y promo.
- **Validación comunitaria y moderación automática:** Botones 👍 / 👎 con trigger en PostgreSQL que oculta ofertas con reportes negativos reiterados.
- **Actualización programada cada 6 horas:** Netlify Scheduled Function + endpoint `/api/cron/sync-offers` que expira ofertas vencidas e ingesta descuentos vigentes desde catálogos públicos.
- **PWA instalable y modo offline:** Funciona como acceso directo en Android/iOS y guarda el último snapshot local para consultar precios dentro del súper sin señal.

---

## Stack y arquitectura

| Capa | Tecnología |
| --- | --- |
| **Frontend / PWA** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Lucide Icons |
| **Mapas y Geo** | Leaflet, OpenStreetMap (Overpass API + Nominatim) |
| **Base de datos y Auth** | Supabase (PostgreSQL + PostGIS `GIST`, Auth SSR, Storage) |
| **Validación y Seguridad** | Zod, Row Level Security (RLS), limpieza EXIF en `<canvas>`, Rate Limiting, HTTP Security Headers |
| **Automatización y Deploy** | Netlify + Netlify Scheduled Functions |

---

## Seguridad implementada

- **Row Level Security (RLS)** habilitado en todas las tablas (`offers`, `stores`, `offer_votes`, `user_shopping_items`, `user_profiles`, `bank_promos`).
- **Privacidad de ubicación:** No se almacena historial de recorridos del usuario en el servidor.
- **Higiene de imágenes:** Eliminación de metadatos EXIF (GPS y modelo de dispositivo) en el cliente antes de subir a Supabase Storage (límite de 2 MB, solo imágenes).
- **Rate limiting:** Límite de 5 publicaciones cada 10 minutos por usuario en `POST /api/offers`.
- **Cron protegido:** `POST /api/cron/sync-offers` exige `CRON_SECRET` y usa credenciales de servicio únicamente en servidor.

---

## Instalación y desarrollo local

> Este proyecto utiliza **`pnpm`**.

1. **Clonar e instalar dependencias:**
   ```bash
   pnpm install
   ```

2. **Configurar variables de entorno:**
   Copiá [.env.example](.env.example) a `.env.local` y completá tus credenciales de Supabase:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_publishable_key
   ```
   *(Opcionales para funciones de servidor/producción: `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `SYSTEM_BOT_USER_ID`, `GEMINI_API_KEY`).*

3. **Aplicar migraciones SQL en Supabase:**
   Ejecutá en orden dentro del **SQL Editor** de Supabase:
   1. `supabase/migrations/20261215000001_init_geospatial_schema.sql`
   2. `supabase/migrations/20261215000002_rls_and_storage.sql`
   3. `supabase/migrations/20261215000003_vote_sync_trigger.sql`
   4. `supabase/seed.sql`

4. **Levantar el servidor de desarrollo:**
   ```bash
   pnpm dev
   ```
   Abrí [http://localhost:3000](http://localhost:3000).

---

## Scripts disponibles

- `pnpm dev` — Inicia el servidor de desarrollo.
- `pnpm run build` — Genera el build optimizado de producción.
- `pnpm run lint` — Ejecuta ESLint.
