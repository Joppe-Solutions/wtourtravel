export const AIRLINE_CATALOG = [
  { iata: 'LA', icao: 'LAN', name: 'LATAM Airlines' },
  { iata: 'JJ', icao: 'TAM', name: 'LATAM Brasil' },
  { iata: 'G3', icao: 'GLO', name: 'GOL Linhas Aéreas' },
  { iata: 'AD', icao: 'AZU', name: 'Azul Linhas Aéreas' },
  { iata: 'CM', icao: 'CMP', name: 'Copa Airlines' },
  { iata: 'AV', icao: 'AVA', name: 'Avianca' },
  { iata: 'AR', icao: 'ARG', name: 'Aerolíneas Argentinas' },
  { iata: 'TP', icao: 'TAP', name: 'TAP Air Portugal' },
  { iata: 'AF', icao: 'AFR', name: 'Air France' },
  { iata: 'KL', icao: 'KLM', name: 'KLM' },
  { iata: 'LH', icao: 'DLH', name: 'Lufthansa' },
  { iata: 'BA', icao: 'BAW', name: 'British Airways' },
  { iata: 'IB', icao: 'IBE', name: 'Iberia' },
  { iata: 'AA', icao: 'AAL', name: 'American Airlines' },
  { iata: 'UA', icao: 'UAL', name: 'United Airlines' },
  { iata: 'DL', icao: 'DAL', name: 'Delta Air Lines' },
  { iata: 'EK', icao: 'UAE', name: 'Emirates' },
  { iata: 'QR', icao: 'QTR', name: 'Qatar Airways' },
  { iata: 'ET', icao: 'ETH', name: 'Ethiopian Airlines' },
  { iata: 'TK', icao: 'THY', name: 'Turkish Airlines' },
  { iata: 'AC', icao: 'ACA', name: 'Air Canada' },
  { iata: 'NH', icao: 'ANA', name: 'All Nippon Airways' },
  { iata: 'AM', icao: 'AMX', name: 'Aeroméxico' },
  { iata: 'H2', icao: 'SKU', name: 'Sky Airline' },
  { iata: 'Z8', icao: 'AZV', name: 'Amaszonas' },
];

export function formatAirlineLabel(airline) {
  const prefix = airline.icao ? `${airline.icao} - (${airline.iata})` : `(${airline.iata})`;
  return `${prefix} ${airline.name}`;
}

export function findAirlineByIata(iata) {
  const code = iata.trim().toUpperCase();
  return AIRLINE_CATALOG.find((airline) => airline.iata === code);
}

export function toAirlineComboboxOptions() {
  return AIRLINE_CATALOG.map((airline) => ({
    value: airline.iata,
    label: formatAirlineLabel(airline),
    description: airline.iata,
  }));
}
