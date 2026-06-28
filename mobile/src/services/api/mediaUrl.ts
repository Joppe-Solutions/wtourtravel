/**
 * Utilitários para resolver URLs de mídia (fotos, avatares) da API Rails.
 */
import { getApiUrl } from './env';
import type { ApiProfilePicture } from '@/types/api-types';

/**
 * Resolve a URL completa de um caminho de mídia relativo.
 * Aceita string, ApiProfilePicture object (com .url), ou null/undefined.
 */
export const resolveMediaUrl = (
  media: string | ApiProfilePicture | null | undefined,
): string | undefined => {
  if (!media) return undefined;

  // ApiProfilePicture object — extrai a URL interna
  if (typeof media === 'object') {
    if (!media.url) return undefined;
    media = media.url;
  }

  // Já é URL completa (http/https)
  if (media.startsWith('http://') || media.startsWith('https://')) {
    return media;
  }

  // Caminho relativo → prefixa com base URL
  const base = getApiUrl().replace(/\/$/, '');
  const path = media.startsWith('/') ? media : `/${media}`;
  return `${base}${path}`;
};

/**
 * Alias — algumas partes do app usam getMediaUrl.
 */
export const getMediaUrl = (media: { url: string }): string => {
  return resolveMediaUrl(media.url) ?? '';
};
