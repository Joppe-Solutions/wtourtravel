import { LatLng } from '@/types/domain';
import { getGoogleMapsApiKey } from '@/services/api/env';
import { isValidCoordinates } from '@/utils/geocoding';

const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';

function decodeGooglePolyline(encoded: string): LatLng[] {
  const points: LatLng[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte: number;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const deltaLat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += deltaLat;

    shift = 0;
    result = 0;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const deltaLng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += deltaLng;

    points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }

  return points;
}

async function fetchGoogleDirectionsPolyline(waypoints: LatLng[]): Promise<LatLng[] | null> {
  const apiKey = getGoogleMapsApiKey();
  if (!apiKey) return null;

  const origin = `${waypoints[0].latitude},${waypoints[0].longitude}`;
  const destination = `${waypoints[waypoints.length - 1].latitude},${waypoints[waypoints.length - 1].longitude}`;
  const via =
    waypoints.length > 2
      ? `&waypoints=${waypoints
          .slice(1, -1)
          .map((p) => `${p.latitude},${p.longitude}`)
          .join('|')}`
      : '';

  const url =
    `https://maps.googleapis.com/maps/api/directions/json` +
    `?origin=${encodeURIComponent(origin)}` +
    `&destination=${encodeURIComponent(destination)}` +
    `${via}` +
    `&mode=driving` +
    `&language=pt-BR` +
    `&key=${encodeURIComponent(apiKey)}`;

  try {
    const response = await fetch(url);
    const data = (await response.json()) as {
      status?: string;
      routes?: Array<{ overview_polyline?: { points?: string } }>;
    };

    if (data.status !== 'OK') return null;

    const encoded = data.routes?.[0]?.overview_polyline?.points;
    if (!encoded) return null;

    const decoded = decodeGooglePolyline(encoded);
    return decoded.length >= 2 ? decoded : null;
  } catch {
    return null;
  }
}

async function fetchOsrmPolyline(waypoints: LatLng[]): Promise<LatLng[] | null> {
  const coordString = waypoints.map((p) => `${p.longitude},${p.latitude}`).join(';');
  const url = `${OSRM_BASE}/${coordString}?overview=full&geometries=geojson`;

  try {
    const response = await fetch(url);
    const data = (await response.json()) as {
      routes?: Array<{ geometry?: { coordinates?: [number, number][] } }>;
    };
    const coordinates = data?.routes?.[0]?.geometry?.coordinates;

    if (!Array.isArray(coordinates) || coordinates.length < 2) return null;

    return coordinates.map(([lon, lat]) => ({ latitude: lat, longitude: lon }));
  } catch {
    return null;
  }
}

/** Retorna polyline rodoviária entre waypoints (Google Directions → OSRM → linha reta). */
export async function fetchRoadRoutePolyline(waypoints: LatLng[]): Promise<LatLng[]> {
  const valid = waypoints.filter(isValidCoordinates);
  if (valid.length < 2) return valid;

  const googlePolyline = await fetchGoogleDirectionsPolyline(valid);
  if (googlePolyline) return googlePolyline;

  const osrmPolyline = await fetchOsrmPolyline(valid);
  if (osrmPolyline) return osrmPolyline;

  return valid;
}
