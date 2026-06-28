export interface AirportEntry {
  iata: string;
  name: string;
  city: string;
  state?: string;
}

export const AIRPORT_CATALOG: AirportEntry[] = [
  { iata: 'GIG', name: 'Galeão – Antonio Carlos Jobim', city: 'Rio de Janeiro', state: 'RJ' },
  { iata: 'SDU', name: 'Santos Dumont', city: 'Rio de Janeiro', state: 'RJ' },
  { iata: 'GRU', name: 'Guarulhos', city: 'São Paulo', state: 'SP' },
  { iata: 'CGH', name: 'Congonhas', city: 'São Paulo', state: 'SP' },
  { iata: 'VCP', name: 'Viracopos', city: 'Campinas', state: 'SP' },
  { iata: 'BSB', name: 'Brasília', city: 'Brasília', state: 'DF' },
  { iata: 'CNF', name: 'Confins', city: 'Belo Horizonte', state: 'MG' },
  { iata: 'SSA', name: 'Salvador', city: 'Salvador', state: 'BA' },
  { iata: 'REC', name: 'Guararapes', city: 'Recife', state: 'PE' },
  { iata: 'FOR', name: 'Pinto Martins', city: 'Fortaleza', state: 'CE' },
  { iata: 'POA', name: 'Salgado Filho', city: 'Porto Alegre', state: 'RS' },
  { iata: 'CWB', name: 'Afonso Pena', city: 'Curitiba', state: 'PR' },
  { iata: 'FLN', name: 'Hercílio Luz', city: 'Florianópolis', state: 'SC' },
  { iata: 'NAT', name: 'São Gonçalo do Amarante', city: 'Natal', state: 'RN' },
  { iata: 'MAO', name: 'Eduardo Gomes', city: 'Manaus', state: 'AM' },
  { iata: 'BEL', name: 'Val-de-Cans', city: 'Belém', state: 'PA' },
  { iata: 'VIX', name: 'Eurico de Aguiar Salles', city: 'Vitória', state: 'ES' },
  { iata: 'GYN', name: 'Santa Genoveva', city: 'Goiânia', state: 'GO' },
  { iata: 'CGB', name: 'Marechal Rondon', city: 'Cuiabá', state: 'MT' },
  { iata: 'MCZ', name: 'Zumbi dos Palmares', city: 'Maceió', state: 'AL' },
  { iata: 'AJU', name: 'Santa Maria', city: 'Aracaju', state: 'SE' },
  { iata: 'SLZ', name: 'Marechal Cunha Machado', city: 'São Luís', state: 'MA' },
  { iata: 'THE', name: 'Senador Petrônio Portella', city: 'Teresina', state: 'PI' },
  { iata: 'JPA', name: 'Castro Pinto', city: 'João Pessoa', state: 'PB' },
  { iata: 'IGU', name: 'Cataratas', city: 'Foz do Iguaçu', state: 'PR' },
  { iata: 'NVT', name: 'Ministro Victor Konder', city: 'Navegantes', state: 'SC' },
  { iata: 'MIA', name: 'Miami International', city: 'Miami' },
  { iata: 'JFK', name: 'John F. Kennedy', city: 'New York' },
  { iata: 'EZE', name: 'Ministro Pistarini', city: 'Buenos Aires' },
  { iata: 'SCL', name: 'Arturo Merino Benítez', city: 'Santiago' },
  { iata: 'LIM', name: 'Jorge Chávez', city: 'Lima' },
  { iata: 'BOG', name: 'El Dorado', city: 'Bogotá' },
  { iata: 'PTY', name: 'Tocumen', city: 'Panamá' },
  { iata: 'LIS', name: 'Humberto Delgado', city: 'Lisboa' },
  { iata: 'MAD', name: 'Adolfo Suárez Madrid-Barajas', city: 'Madrid' },
  { iata: 'CDG', name: 'Charles de Gaulle', city: 'Paris' },
  { iata: 'DXB', name: 'Dubai International', city: 'Dubai' },
];

export function formatAirportLabel(airport: AirportEntry): string {
  const location = airport.state ? `${airport.city} - ${airport.state}` : airport.city;
  return `${airport.iata} · ${airport.name} (${location})`;
}

export function findAirportByIata(iata: string): AirportEntry | undefined {
  const code = iata.trim().toUpperCase();
  return AIRPORT_CATALOG.find((airport) => airport.iata === code);
}

/** Verifica sigla IATA como token isolado (evita "BEL" dentro de "Belmont"). */
export function containsIataCode(text: string, iata: string): boolean {
  const code = iata.trim().toUpperCase();
  if (!/^[A-Z0-9]{3}$/.test(code)) return false;
  return new RegExp(`\\b${code}\\b`, 'i').test(text);
}

function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function foldText(value: string): string {
  return stripAccents(value).toUpperCase();
}

export function guessAirportFromText(text: string): string | null {
  const normalized = foldText(text);

  const keywords: Record<string, string> = {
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
      if (
        containsIataCode(text, airport.iata) ||
        normalized.includes(foldedName)
      ) {
        return airport.iata;
      }
    }
  }

  for (const airport of AIRPORT_CATALOG) {
    if (containsIataCode(text, airport.iata)) {
      return airport.iata;
    }

    const foldedName = foldText(airport.name);
    if (foldedName.length >= 6 && normalized.includes(foldedName)) {
      return airport.iata;
    }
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
