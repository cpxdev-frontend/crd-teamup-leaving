export const CORS_PROXY = 'https://proxy.corsfix.com/?';
const CORSFIX_HEADERS = {
  'x-corsfix-key': 'cfx_bd101a40240944ab1dee4b2323dae67f',
};
export const PHOTON_URL = 'https://photon.komoot.io/api/';
export const PHOTON_REVERSE_URL = 'https://photon.komoot.io/reverse';

export const BANGKOK_BIAS = { lat: 13.7563, lon: 100.5018 };
export const PHOTON_SEARCH_LIMIT = 8;
export const PHOTON_SEARCH_TIMEOUT_MS = 8000;

const uniqueJoin = (parts) =>
  [...new Set(parts.filter(Boolean))].join(' · ');

const thaiName = (properties, field = 'name') => (
  properties[`${field}:th`]
  || (field === 'name' ? properties.th : null)
  || null
);

export function toOption(feature, index) {
  const properties = feature.properties || {};
  const [lng, lat] = feature.geometry?.coordinates || [];
  const primary = thaiName(properties)
    || properties.name
    || properties.street
    || properties.locality
    || properties.district
    || properties.city
    || 'สถานที่';
  const street = thaiName(properties, 'street') || properties.street;
  const address = uniqueJoin([
    street !== primary ? street : null,
    properties.locality,
    properties.district,
    properties.city,
    properties.state,
    properties.postcode,
    properties.country,
  ]);

  return {
    id: `${properties.osm_type || 'place'}-${properties.osm_id || index}`,
    key: `${properties.osm_type || 'place'}-${properties.osm_id || index}`,
    label: uniqueJoin([primary, address]),
    coordinates: Number.isFinite(lat) && Number.isFinite(lng)
      ? { lat, lng }
      : null,
  };
}

export async function searchPlaces(
  query,
  { signal, limit = PHOTON_SEARCH_LIMIT } = {},
) {
  // ใส่พารามิเตอร์ให้ URL ของ Photon ก่อน แล้วค่อยต่อ proxy ตอน fetch
  const url = new URL(PHOTON_URL);
  url.searchParams.set('q', query);
  url.searchParams.set('limit', String(limit));
  url.searchParams.set('lat', String(BANGKOK_BIAS.lat));
  url.searchParams.set('lon', String(BANGKOK_BIAS.lon));

  const controller = new AbortController();
  const abortFromCaller = () => controller.abort();
  let timedOut = false;

  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', abortFromCaller, { once: true });
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, PHOTON_SEARCH_TIMEOUT_MS);

  try {
    const response = await fetch(`${CORS_PROXY}${url}`, {
      signal: controller.signal,
      headers: CORSFIX_HEADERS,
    });
    if (!response.ok) throw new Error('Location search failed');

    const data = await response.json();
    return (data.features || [])
      .map(toOption)
      .filter((option) => option.coordinates);
  } catch (error) {
    if (timedOut) throw new Error('Location search timed out');
    throw error;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromCaller);
  }
}

export async function reverseGeocode(coordinates, signal) {
  const url = new URL(PHOTON_REVERSE_URL);
  url.searchParams.set('lat', String(coordinates.lat));
  url.searchParams.set('lon', String(coordinates.lng));

  const response = await fetch(`${CORS_PROXY}${url}`, {
    signal,
    headers: CORSFIX_HEADERS,
  });
  if (!response.ok) throw new Error('Reverse geocoding failed');

  const data = await response.json();
  const feature = data.features?.[0];
  return feature ? toOption(feature, 0).label : '';
}
