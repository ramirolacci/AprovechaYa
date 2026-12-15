-- Datos iniciales de prueba (Promos bancarias nacionales + sucursales de ejemplo en Hurlingham)
-- La app funciona en todo el país por coordenadas; estas sucursales sirven para probar el flujo inicial.

insert into public.bank_promos (wallet_name, chain, discount_percent, max_cap_ars, valid_days, description)
values
  ('Cuenta DNI', null, 20, 6000, '{3,4}', '20% de descuento en comercios de cercanía adheridos (miércoles y jueves)'),
  ('MODO', 'Carrefour', 25, 10000, '{5}', '25% con bancos adheridos pagando con QR MODO los viernes'),
  ('Mercado Pago', 'Día', 15, 4500, '{2}', '15% de descuento los martes pagando con dinero en cuenta'),
  ('Mi Carrefour', 'Carrefour', 15, null, '{0,1,2,3,4,5,6}', 'Descuentos exclusivos con tarjeta Mi Carrefour todos los días')
on conflict do nothing;

insert into public.stores (osm_id, name, chain, address, city, province, location, lat, lng, verified)
values
  (
    'seed/carrefour-cinco-esquinas',
    'Carrefour Cinco Esquinas',
    'Carrefour',
    'Av. Vergara y Av. Julio A. Roca',
    'Hurlingham',
    'Buenos Aires',
    extensions.st_setsrid(extensions.st_makepoint(-58.6369, -34.5889), 4326)::extensions.geography,
    -34.5889,
    -58.6369,
    true
  ),
  (
    'seed/dia-hurlingham-centro',
    'Supermercado Día Vergara',
    'Día',
    'Av. Vergara 4120',
    'Hurlingham',
    'Buenos Aires',
    extensions.st_setsrid(extensions.st_makepoint(-58.6392, -34.5914), 4326)::extensions.geography,
    -34.5914,
    -58.6392,
    true
  ),
  (
    'seed/coto-hurlingham',
    'Coto Hurlingham',
    'Coto',
    'Av. Vergara 2500',
    'Villa Tesei',
    'Buenos Aires',
    extensions.st_setsrid(extensions.st_makepoint(-58.6345, -34.6142), 4326)::extensions.geography,
    -34.6142,
    -58.6345,
    true
  )
on conflict (osm_id) do nothing;
