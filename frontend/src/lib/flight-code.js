import { findAirlineByIata } from '../data/airline-catalog';

const CARRIER_NAMES = {
  LA: 'LATAM',
  JJ: 'LATAM',
  G3: 'GOL',
  AD: 'Azul',
  TP: 'TAP',
  AF: 'Air France',
  KL: 'KLM',
  LH: 'Lufthansa',
  AA: 'American Airlines',
  UA: 'United',
  DL: 'Delta',
  EK: 'Emirates',
  QR: 'Qatar Airways',
  AR: 'Aerolíneas Argentinas',
  CM: 'Copa Airlines',
  AV: 'Avianca',
};

export function buildFlightCode(carrierCode, flightNumber) {
  const carrier = carrierCode.trim().toUpperCase();
  const number = sanitizeFlightNumberDigits(flightNumber);
  if (!/^[A-Z0-9]{2}$/.test(carrier) || !number) return null;
  return `${carrier}-${number}`;
}

export function sanitizeFlightNumberDigits(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 4);
}

export function parseFlightCode(raw) {
  const normalized = splitStoredFlightNumber(raw).flightCode.trim().toUpperCase().replace(/\s+/g, '');
  if (!normalized) return null;

  const match = normalized.match(/^([A-Z0-9]{2})(?:-?)(\d{1,4})$/);
  if (!match) return null;

  const carrierCode = match[1];
  const flightNumber = match[2].replace(/^0+/, '') || match[2];

  return { carrierCode, flightNumber, formatted: `${carrierCode}-${flightNumber}` };
}

export function splitStoredFlightNumber(raw) {
  const normalized = String(raw || '').trim().toUpperCase();
  if (!normalized) return { flightCode: '', airportCode: null };

  const match = normalized.match(/^(.+?)@([A-Z]{3})$/);
  if (!match) return { flightCode: normalized, airportCode: null };

  return { flightCode: match[1].trim(), airportCode: match[2] };
}

export function buildStoredFlightNumber(flightCode, airportCode) {
  const parsed = parseFlightCode(flightCode);
  if (!parsed) return String(flightCode || '').trim() || null;

  const airport = airportCode?.trim().toUpperCase();
  if (!airport || !/^[A-Z]{3}$/.test(airport)) return parsed.formatted;

  return `${parsed.formatted}@${airport}`;
}

export function getCarrierName(carrierCode) {
  return CARRIER_NAMES[carrierCode.toUpperCase()] ?? null;
}

export function boardingTimeToFlightDate(boardingTime) {
  if (!boardingTime?.trim()) return null;
  const [datePart] = boardingTime.split('T');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return null;
  return datePart;
}

export function parseIsoDurationMinutes(duration) {
  if (!duration) return null;
  const match = duration.match(/^PT(-?)((?:\d+)H)?((?:\d+)M)?$/);
  if (!match) return null;
  const sign = match[1] === '-' ? -1 : 1;
  const hours = match[2] ? Number(match[2].replace('H', '')) : 0;
  const minutes = match[3] ? Number(match[3].replace('M', '')) : 0;
  return sign * (hours * 60 + minutes);
}

export function formatIsoDurationLabel(duration) {
  const totalMinutes = parseIsoDurationMinutes(duration);
  if (totalMinutes === null) return null;
  const absMinutes = Math.abs(totalMinutes);
  const hours = Math.floor(absMinutes / 60);
  const minutes = absMinutes % 60;
  if (hours && minutes) return `${hours}h ${minutes}min`;
  if (hours) return `${hours}h`;
  return `${minutes}min`;
}

export function formatDateTimeLocal(isoDateTime) {
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return isoDateTime;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function parseVooRotaFromStorage(numeroVoo, companhiaAerea) {
  const { flightCode, airportCode } = splitStoredFlightNumber(numeroVoo);
  const parsed = parseFlightCode(flightCode);
  const airline = findAirlineFromNameOrCode(companhiaAerea, parsed?.carrierCode);

  return {
    codigoCompanhia: parsed?.carrierCode || airline?.iata || '',
    numeroVooDigitos: parsed?.flightNumber || '',
    codigoAeroporto: airportCode || '',
    companhiaAerea: companhiaAerea || airline?.name || '',
  };
}

function findAirlineFromNameOrCode(companhiaAerea, carrierCode) {
  if (carrierCode) return findAirlineByIata(carrierCode);
  return null;
}

export function serializeVooRotaFields({ codigoCompanhia, numeroVooDigitos, codigoAeroporto, companhiaAerea }) {
  const flightCode = buildFlightCode(codigoCompanhia || '', numeroVooDigitos || '');
  return {
    numeroVoo: flightCode ? buildStoredFlightNumber(flightCode, codigoAeroporto) : '',
    companhiaAerea: companhiaAerea || '',
  };
}
