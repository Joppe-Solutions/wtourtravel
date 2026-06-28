/**
 * Formata uma string ISO em "HH:mm" no fuso local do dispositivo.
 */
export const formatTime = (isoDate: string): string => {
  try {
    const d = new Date(isoDate);
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '--:--';
  }
};

/**
 * Formata ISO em "dd/MM • HH:mm".
 */
export const formatDateTime = (isoDate: string): string => {
  try {
    const d = new Date(isoDate);
    const date = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    const time = formatTime(isoDate);
    return `${date} • ${time}`;
  } catch {
    return '--/-- • --:--';
  }
};

export const formatFullDateTime = (isoDate: string): string => {
  try {
    const d = new Date(isoDate);
    const date = d.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
    const time = formatTime(isoDate);
    return `${date} • ${time}`;
  } catch {
    return '--';
  }
};

export const formatMoney = (cents?: number | null, currency = 'BRL'): string => {
  if (cents == null) return '—';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: currency.toUpperCase() === 'BRL' ? 'BRL' : currency.toUpperCase(),
  }).format(cents / 100);
};

/**
 * Devolve a distância em minutos entre `iso` e agora (positiva = futuro).
 */
export const minutesFromNow = (iso: string): number => {
  const diffMs = new Date(iso).getTime() - Date.now();
  return Math.round(diffMs / 60000);
};

export const pluralize = (n: number, singular: string, plural: string) =>
  n === 1 ? singular : plural;

export const formatEstimatedKilometers = (km?: number | null): string => {
  if (km == null || !Number.isFinite(km)) return '—';
  return `${km.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;
};

export const formatEstimatedHours = (hours?: number | null): string => {
  if (hours == null || !Number.isFinite(hours)) return '—';
  const totalMinutes = Math.round(hours * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}min`;
  if (h > 0) return `${h}h`;
  return `${m}min`;
};

export const formatCoords = ({ latitude, longitude }: { latitude: number; longitude: number }) =>
  `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
