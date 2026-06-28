/** Catálogo IATA — alinhado ao projeto WTT (worldtourtravel_frontend). */
export const AIRPORT_CATALOG = [
  { iata: 'GIG', name: 'Galeão – Antonio Carlos Jobim', city: 'Rio de Janeiro', state: 'RJ', lat: -22.809999, lon: -43.250556 },
  { iata: 'SDU', name: 'Santos Dumont', city: 'Rio de Janeiro', state: 'RJ', lat: -22.910461, lon: -43.163133 },
  { iata: 'GRU', name: 'Guarulhos', city: 'São Paulo', state: 'SP', lat: -23.435556, lon: -46.473056 },
  { iata: 'CGH', name: 'Congonhas', city: 'São Paulo', state: 'SP', lat: -23.62611, lon: -46.656389 },
  { iata: 'VCP', name: 'Viracopos', city: 'Campinas', state: 'SP', lat: -23.007778, lon: -47.134444 },
  { iata: 'BSB', name: 'Brasília', city: 'Brasília', state: 'DF', lat: -15.871111, lon: -47.918611 },
  { iata: 'CNF', name: 'Confins', city: 'Belo Horizonte', state: 'MG', lat: -19.624444, lon: -43.971944 },
  { iata: 'SSA', name: 'Guararapes', city: 'Salvador', state: 'BA', lat: -12.908611, lon: -38.3225 },
  { iata: 'REC', name: 'Guararapes', city: 'Recife', state: 'PE', lat: -8.126389, lon: -34.923889 },
  { iata: 'FOR', name: 'Pinto Martins', city: 'Fortaleza', state: 'CE', lat: -3.776111, lon: -38.532222 },
  { iata: 'POA', name: 'Salgado Filho', city: 'Porto Alegre', state: 'RS', lat: -29.994722, lon: -51.171111 },
  { iata: 'CWB', name: 'Afonso Pena', city: 'Curitiba', state: 'PR', lat: -25.528475, lon: -49.175775 },
  { iata: 'FLN', name: 'Hercílio Luz', city: 'Florianópolis', state: 'SC', lat: -27.670278, lon: -48.5525 },
  { iata: 'NAT', name: 'São Gonçalo do Amarante', city: 'Natal', state: 'RN', lat: -5.768056, lon: -35.376111 },
  { iata: 'MAO', name: 'Eduardo Gomes', city: 'Manaus', state: 'AM', lat: -3.038611, lon: -60.049722 },
  { iata: 'BEL', name: 'Val-de-Cans', city: 'Belém', state: 'PA', lat: -1.379167, lon: -48.476111 },
  { iata: 'VIX', name: 'Eurico de Aguiar Salles', city: 'Vitória', state: 'ES', lat: -20.258056, lon: -40.286389 },
  { iata: 'GYN', name: 'Santa Genoveva', city: 'Goiânia', state: 'GO', lat: -16.632036, lon: -49.220766 },
  { iata: 'CGB', name: 'Marechal Rondon', city: 'Cuiabá', state: 'MT', lat: -15.652931, lon: -56.116719 },
  { iata: 'MCZ', name: 'Zumbi dos Palmares', city: 'Maceió', state: 'AL', lat: -9.510808, lon: -35.791678 },
  { iata: 'AJU', name: 'Santa Maria', city: 'Aracaju', state: 'SE', lat: -10.984, lon: -37.070278 },
  { iata: 'SLZ', name: 'Marechal Cunha Machado', city: 'São Luís', state: 'MA', lat: -2.585361, lon: -44.234139 },
  { iata: 'THE', name: 'Senador Petrônio Portella', city: 'Teresina', state: 'PI', lat: -5.059722, lon: -42.823611 },
  { iata: 'JPA', name: 'Castro Pinto', city: 'João Pessoa', state: 'PB', lat: -7.148333, lon: -34.950833 },
  { iata: 'IGU', name: 'Cataratas', city: 'Foz do Iguaçu', state: 'PR', lat: -25.596667, lon: -54.487222 },
  { iata: 'NVT', name: 'Ministro Victor Konder', city: 'Navegantes', state: 'SC', lat: -26.879999, lon: -48.651389 },
  { iata: 'MIA', name: 'Miami International', city: 'Miami', lat: 25.795865, lon: -80.287046 },
  { iata: 'JFK', name: 'John F. Kennedy', city: 'New York', lat: 40.641311, lon: -73.778139 },
  { iata: 'EZE', name: 'Ministro Pistarini', city: 'Buenos Aires', lat: -34.822222, lon: -58.535833 },
  { iata: 'SCL', name: 'Arturo Merino Benítez', city: 'Santiago', lat: -33.392972, lon: -70.785803 },
  { iata: 'LIM', name: 'Jorge Chávez', city: 'Lima', lat: -12.021889, lon: -77.114319 },
  { iata: 'BOG', name: 'El Dorado', city: 'Bogotá', lat: 4.701594, lon: -74.146947 },
  { iata: 'PTY', name: 'Tocumen', city: 'Panamá', lat: 9.071364, lon: -79.383453 },
  { iata: 'LIS', name: 'Humberto Delgado', city: 'Lisboa', lat: 38.781311, lon: -9.135919 },
  { iata: 'MAD', name: 'Adolfo Suárez Madrid-Barajas', city: 'Madrid', lat: 40.498333, lon: -3.567592 },
  { iata: 'CDG', name: 'Charles de Gaulle', city: 'Paris', lat: 49.009722, lon: 2.547778 },
  { iata: 'DXB', name: 'Dubai International', city: 'Dubai', lat: 25.252778, lon: 55.364444 },
];

export function formatAirportLabel(airport) {
  const location = airport.state ? `${airport.city} - ${airport.state}` : airport.city;
  return `${airport.iata} · ${airport.name} (${location})`;
}

export function findAirportByIata(iata) {
  const code = iata.trim().toUpperCase();
  return AIRPORT_CATALOG.find((airport) => airport.iata === code);
}

export function containsIataCode(text, iata) {
  const code = iata.trim().toUpperCase();
  if (!/^[A-Z0-9]{3}$/.test(code)) return false;
  return new RegExp(`\\b${code}\\b`, 'i').test(text);
}

function stripAccents(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function foldText(value) {
  return stripAccents(value).toUpperCase();
}

export function toAirportComboboxOptions() {
  return AIRPORT_CATALOG.map((airport) => ({
    value: airport.iata,
    label: formatAirportLabel(airport),
    description: airport.city,
  }));
}

export function guessAirportFromText(text) {
  const normalized = foldText(text);

  const keywords = {
    GALEAO: 'GIG',
    GUARULHOS: 'GRU',
    CONGONHAS: 'CGH',
    'SANTOS DUMONT': 'SDU',
    BRASILIA: 'BSB',
    CONFINS: 'CNF',
    TOM_JOBIM: 'GIG',
    ANTONIO_CARLOS_JOBIM: 'GIG',
  };

  for (const [keyword, iata] of Object.entries(keywords)) {
    const key = keyword.replace(/_/g, ' ');
    if (normalized.includes(key)) return iata;
  }

  if (normalized.includes('AIRPORT') || normalized.includes('AEROPORTO')) {
    for (const airport of AIRPORT_CATALOG) {
      const foldedName = foldText(airport.name);
      if (containsIataCode(text, airport.iata) || normalized.includes(foldedName)) {
        return airport.iata;
      }
    }
  }

  for (const airport of AIRPORT_CATALOG) {
    if (containsIataCode(text, airport.iata)) return airport.iata;
    const foldedName = foldText(airport.name);
    if (foldedName.length >= 6 && normalized.includes(foldedName)) return airport.iata;
  }

  const iataMatch = normalized.match(/\b([A-Z0-9]{3})\b/g);
  if (iataMatch) {
    for (const code of iataMatch) {
      const airport = findAirportByIata(code);
      if (airport) return airport.iata;
    }
  }

  return null;
}

export function airportToEndereco(airport) {
  return {
    endereco: formatAirportLabel(airport),
    cidade: airport.city,
    estado: airport.state || '',
    lat: airport.lat ?? null,
    lon: airport.lon ?? null,
  };
}
