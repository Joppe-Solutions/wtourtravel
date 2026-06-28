import { enderecoFromPlace, parsePlacesApiPlace } from '../utils/place-address';

const PLACES_PROXY_BASE = '/google-places-api';
const AUTOCOMPLETE_URL = `${PLACES_PROXY_BASE}/autocomplete`;

function createSessionToken() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function mapPlacesError(status, payload) {
  const message = payload?.error?.message ?? '';

  if (status === 403 || payload?.error?.status === 'PERMISSION_DENIED') {
    return 'Ative a "Places API (New)" no Google Cloud e libere-a na chave de API.';
  }

  if (message.includes('legacy API') || message.includes('LegacyApiNotActivated')) {
    return 'Ative a "Places API (New)" no Google Cloud e libere-a na chave de API.';
  }

  return message || 'Falha ao buscar endereços no Google Places.';
}

export function createPlacesSessionToken() {
  return createSessionToken();
}

export async function fetchPlaceSuggestions(input, sessionToken, signal) {
  const trimmed = input.trim();
  if (trimmed.length < 2) return [];

  const response = await fetch(AUTOCOMPLETE_URL, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-FieldMask': 'suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat',
    },
    body: JSON.stringify({
      input: trimmed,
      includedRegionCodes: ['br'],
      languageCode: 'pt-BR',
      sessionToken,
    }),
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(mapPlacesError(response.status, payload));
  }

  return (payload.suggestions ?? [])
    .map((item) => item.placePrediction)
    .filter((prediction) => Boolean(prediction?.placeId))
    .map((prediction) => ({
      placeId: prediction.placeId,
      description: prediction.text?.text ?? prediction.structuredFormat?.mainText?.text ?? '',
      mainText: prediction.structuredFormat?.mainText?.text ?? prediction.text?.text ?? '',
      secondaryText: prediction.structuredFormat?.secondaryText?.text ?? '',
    }))
    .filter((prediction) => prediction.description.trim().length > 0);
}

export async function fetchPlaceDetailsAsEndereco(placeId, sessionToken, signal) {
  const response = await fetch(`${PLACES_PROXY_BASE}/places/${encodeURIComponent(placeId)}`, {
    method: 'GET',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-FieldMask': 'id,formattedAddress,addressComponents,location,displayName,primaryType,types',
      'X-Goog-Session-Token': sessionToken,
    },
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(mapPlacesError(response.status, payload));
  }

  const parsed = parsePlacesApiPlace(payload);
  if (!parsed?.label) {
    throw new Error('Não foi possível interpretar o endereço selecionado.');
  }

  return enderecoFromPlace(parsed);
}
