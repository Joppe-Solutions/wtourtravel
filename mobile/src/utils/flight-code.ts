/** Separa o código do voo de um aeroporto de escopo opcional salvo como `LA-3456@GIG`. */
export function splitStoredFlightNumber(raw: string): { flightCode: string; airportCode: string | null } {
  const normalized = raw.trim().toUpperCase();
  if (!normalized) return { flightCode: '', airportCode: null };

  const match = normalized.match(/^(.+?)@([A-Z]{3})$/);
  if (!match) return { flightCode: normalized, airportCode: null };

  return {
    flightCode: match[1].trim(),
    airportCode: match[2],
  };
}
