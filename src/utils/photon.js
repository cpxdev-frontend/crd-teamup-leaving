import corsfix, { CorsfixError } from 'corsfix';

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

// เรียก API ผ่าน Corsfix SDK แล้วคืนค่าเป็น JSON
async function fetchJson(url, { signal, errorMessage }) {
  try {
    const response = await corsfix.fetch(url, { signal });
    // error จาก Photon เอง (เช่น 400, 500) ยังต้องเช็ก response.ok
    if (!response.ok) throw new Error(errorMessage);
    return await response.json();
  } catch (error) {
    // error จากตัว proxy (เช่น โดเมนไม่ได้ลงทะเบียน, rate limit)
    // เก็บรายละเอียดไว้ใน cause เพื่อใช้ debug
    if (error instanceof CorsfixError) {
      throw new Error(errorMessage, { cause: error });
    }
    throw error;
  }
}

export async function searchPlaces(
  query,
  { signal, limit = PHOTON_SEARCH_LIMIT } = {},
) {
  // ส่ง URL ของ Photon ให้ corsfix ได้เลย SDK จะ encode และต่อ proxy ให้เอง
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
    const data = await fetchJson(url, {
      signal: controller.signal,
      errorMessage: 'Location search failed',
    });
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

  const data = await fetchJson(url, {
    signal,
    errorMessage: 'Reverse geocoding failed',
  });
  const feature = data.features?.[0];
  return feature ? toOption(feature, 0).label : '';
}
