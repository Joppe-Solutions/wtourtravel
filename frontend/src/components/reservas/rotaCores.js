/** Cores unificadas entre cards do itinerário e legenda/marcadores do mapa. */
export const CORES_PONTO_ROTA = {
  pickup: {
    hex: '#22c55e',
    border: 'border-emerald-100 bg-emerald-50/40',
    badge: 'bg-emerald-600',
    titulo: 'text-emerald-700',
    legenda: 'Partida',
  },
  stopping_point: {
    hex: '#f97316',
    border: 'border-amber-100 bg-amber-50/40',
    badge: 'bg-amber-500',
    titulo: 'text-amber-700',
    legenda: 'Parada',
  },
  dropoff: {
    hex: '#ef4444',
    border: 'border-rose-100 bg-rose-50/40',
    badge: 'bg-rose-600',
    titulo: 'text-rose-700',
    legenda: 'Destino',
  },
};

/** Cores das linhas de trajeto no mapa (ida vs volta). */
export const CORES_TRAJETO_PERNA = {
  ida: {
    hex: '#4f46e5',
    legenda: 'Trajeto ida',
    dash: undefined,
  },
  volta: {
    hex: '#7c3aed',
    legenda: 'Trajeto volta',
    dash: '12 8',
  },
};

export function isRoundTripPontos(pontos = []) {
  return pontos.some((p) => p.perna === 'volta');
}

export function agruparPontosPorPerna(pontos = []) {
  const ida = pontos.filter((p) => p.perna !== 'volta');
  const volta = pontos.filter((p) => p.perna === 'volta');
  const grupos = [];
  if (ida.length >= 2) grupos.push({ perna: 'ida', pontos: ida });
  if (volta.length >= 2) grupos.push({ perna: 'volta', pontos: volta });
  if (grupos.length === 0 && pontos.length >= 2) grupos.push({ perna: 'ida', pontos });
  return grupos;
}

export function rotuloMarcadorMapa(tipo, indiceParada = 0, { perna = 'ida', roundTrip = false } = {}) {
  const suf = roundTrip ? (perna === 'volta' ? '2' : '1') : '';
  if (tipo === 'pickup') return `P${suf}`;
  if (tipo === 'dropoff') return `D${suf}`;
  return String(indiceParada + 1);
}

export function rotuloTipoPonto(ponto, indiceParada = 0) {
  if (typeof ponto === 'object' && ponto?.rotulo) {
    return ponto.rotulo.replace(' — ', ' · ');
  }
  const tipo = typeof ponto === 'string' ? ponto : ponto?.tipo;
  if (tipo === 'pickup') return 'Partida';
  if (tipo === 'dropoff') return 'Destino';
  if (tipo === 'stopping_point') return `Parada ${indiceParada + 1}`;
  return 'Ponto';
}

export function tituloPerna(perna) {
  return perna === 'volta' ? 'Perna de volta' : 'Perna de ida';
}
