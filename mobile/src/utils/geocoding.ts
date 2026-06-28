/**
 * Utilitário de geocoding para converter endereços em coordenadas.
 *
 * Usa Nominatim (OpenStreetMap) — gratuito, sem API key.
 * Para produção, considere Google Maps Geocoding API.
 */

import { LatLng } from '@/types/domain';

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org/search';

// Cache simples para evitar requisições repetidas
const geocodeCache = new Map<string, LatLng>();

/**
 * Converte um endereço em coordenadas (lat/lng).
 *
 * @param address - Endereço completo ou parcial
 * @param city - Cidade (opcional, melhora a precisão)
 * @param state - Estado (opcional)
 * @returns Coordenadas ou null se não encontrar
 */
export const geocodeAddress = async (
  address: string,
  city?: string | null,
  state?: string | null,
): Promise<LatLng | null> => {
  // Monta a query de busca
  const parts = [address, city, state, 'Brasil'].filter(Boolean);
  const query = parts.join(', ');

  // Verifica cache
  const cacheKey = query.toLowerCase().trim();
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey)!;
  }

  try {
    const params = new URLSearchParams({
      q: query,
      format: 'json',
      limit: '1',
      countrycodes: 'br',
    });

    const response = await fetch(`${NOMINATIM_BASE}?${params.toString()}`, {
      headers: {
        'User-Agent': 'WTTDriver/1.0 (contato@worldtourtravel.com.br)',
      },
    });

    if (!response.ok) return null;

    const results = await response.json() as Array<{
      lat: string;
      lon: string;
    }>;

    if (results.length === 0) return null;

    const coords: LatLng = {
      latitude: parseFloat(results[0].lat),
      longitude: parseFloat(results[0].lon),
    };

    // Salva no cache
    geocodeCache.set(cacheKey, coords);

    return coords;
  } catch {
    return null;
  }
};

/**
 * Verifica se coordenadas são válidas (não 0,0 e não null).
 */
export const isValidCoordinates = (coords: LatLng | null | undefined): coords is LatLng => {
  if (!coords) return false;
  return coords.latitude !== 0 && coords.longitude !== 0;
};

/**
 * Versão síncrona: não faz geocoding, apenas retorna coords existentes
 * ou null coords (marcador de coordenada ausente).
 * Usado no mapper síncrono para evitar bloquear a UI.
 */
export const ensureCoordinatesSync = (
  coords: LatLng | undefined | null,
  _address?: string | null,
): LatLng => {
  // Se já tem coordenadas válidas, retorna
  if (coords && isValidCoordinates(coords)) {
    return coords;
  }

  // Se não tem coords válidas, retorna null coords (0,0) como marcador
  // O componente de mapa deve tratar isso e não renderizar o marcador
  // ou mostrar um aviso. Geocoding em background pode atualizar depois.
  return { latitude: 0, longitude: 0 };
};
