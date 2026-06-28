import { containsIataCode, findAirportByIata, formatAirportLabel, guessAirportFromText } from '@/data/airport-catalog';

export interface RouteAddressParts {
  address?: string | null;
  number?: string | null;
  complement?: string | null;
  city?: string | null;
  state?: string | null;
  flightNumber?: string | null;
  routeGroup?: 'pickup' | 'dropoff' | 'stopping_point' | string | null;
}

const LODGING_PATTERN = /\b(hotel|hostel|pousada|resort|inn|suites?|palace|flat|apart(?:amento| hotel)?)\b/i;

const STREET_PREFIX_PATTERN = /^(r\.|rua|av\.|avenida|trav\.|travessa|al\.|alameda|estrada|rod\.|rodovia|tv\.|beco|largo|praça|praca)\b/i;

export function isEnrichedAirportLabel(address: string): boolean {
  return /^[A-Z0-9]{3}\s·\s/.test(address.trim());
}

export function looksLikeStreetAddress(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (STREET_PREFIX_PATTERN.test(trimmed)) return true;
  if (/\b\d{5}-?\d{3}\b/.test(trimmed)) return true;
  if (/,\s*\d+[\s,-]/.test(trimmed)) return true;
  if (/^\d+[,\s-]/.test(trimmed)) return true;
  return false;
}

export function looksLikeLodgingAddress(text: string): boolean {
  return LODGING_PATTERN.test(text);
}

function joinAddressLine(route: RouteAddressParts): string {
  return [route.address, route.number, route.complement]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(', ');
}

function composeRouteAddressLine(route: RouteAddressParts): string {
  const address = route.address?.trim() ?? '';
  const line = joinAddressLine(route);
  const region = [route.city, route.state].filter(Boolean).join(', ');
  if (!region) return line || address || '—';
  if (line.includes(region) || address.includes(region)) return line || address;
  return [line || address, region].filter(Boolean).join(', ') || 'Endereço não informado';
}

const AIRPORT_IATA_IN_TEXT = ['GIG', 'SDU', 'GRU', 'CGH', 'VCP', 'BSB', 'CNF', 'SSA', 'REC', 'FOR', 'POA', 'CWB', 'FLN', 'IGU'];

export function normalizeAirportDisplayLabel(address: string): string | null {
  const trimmed = address.trim();
  if (!trimmed) return null;
  if (isEnrichedAirportLabel(trimmed)) return trimmed;
  if (looksLikeStreetAddress(trimmed) || looksLikeLodgingAddress(trimmed)) return null;

  const folded = trimmed.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const mentionsAirport =
    folded.includes('AEROPORTO')
    || folded.includes('AIRPORT')
    || folded.includes('GALEAO')
    || folded.includes('GUARULHOS')
    || folded.includes('CONGONHAS')
    || folded.includes('SANTOS DUMONT')
    || folded.includes('TOM JOBIM')
    || AIRPORT_IATA_IN_TEXT.some((code) => containsIataCode(trimmed, code));

  if (!mentionsAirport) return null;

  const iata = guessAirportFromText(trimmed);
  if (!iata) return null;

  const airport = findAirportByIata(iata);
  return airport ? formatAirportLabel(airport) : null;
}

export function formatRouteAddressLabel(address: string | null | undefined): string {
  const trimmed = address?.trim() ?? '';
  if (!trimmed) return '';
  return normalizeAirportDisplayLabel(trimmed) ?? trimmed;
}

export function formatRouteDisplayLabel(route?: RouteAddressParts | null): string {
  if (!route?.address?.trim()) return '—';

  const address = route.address.trim();
  if (isEnrichedAirportLabel(address)) return address;

  const normalizedAirport = normalizeAirportDisplayLabel(address);
  if (normalizedAirport) return normalizedAirport;

  return composeRouteAddressLine(route);
}

export function formatRouteShortLabel(route?: RouteAddressParts | null): string {
  const full = formatRouteDisplayLabel(route);
  if (full === '—' || full === 'Endereço não informado') return full;

  const airportShort = full.match(/^([A-Z0-9]{3}\s·\s[^(\—]+)/);
  if (airportShort) return airportShort[1].replace(/\s+$/, '');

  if (full.includes(' — ')) return full.split(' — ')[0].trim();

  const firstSegment = full.split(',')[0]?.trim();
  return firstSegment || full;
}

export function routePartsFromApiRoute(route: {
  address?: string | null;
  number?: string | null;
  complement?: string | null;
  city?: string | null;
  state?: string | null;
  flight_number?: string | null;
  route_group?: string | null;
}): RouteAddressParts {
  return {
    address: route.address,
    number: route.number,
    complement: route.complement,
    city: route.city,
    state: route.state,
    flightNumber: null,
    routeGroup: route.route_group,
  };
}
