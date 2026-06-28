/**
 * Monta a sequência de checkpoints do app motorista a partir das rotas da reserva.
 */

function buildDefaultCheckpoints(reservaId, rotas = []) {
  const pickup = rotas.find((r) => r.grupoRota === 'pickup');
  const dropoff = rotas.find((r) => r.grupoRota === 'dropoff');
  const paradas = rotas
    .filter((r) => r.grupoRota === 'stopping_point')
    .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));

  const now = new Date().toISOString();
  const defs = [
    { description: 'going_to_pickup_place', routeId: pickup?.id },
    { description: 'arived_on_boarding_area', routeId: pickup?.id },
    { description: 'passenger_in_the_car', routeId: pickup?.id },
    ...paradas.map((parada, index) => ({
      description: 'going_to_intermediate_place',
      routeId: parada.id,
      intermediateIndex: index + 1,
      intermediateLabel: parada.endereco || `Parada ${index + 1}`,
    })),
    { description: 'going_to_dropoff_place', routeId: dropoff?.id },
    { description: 'arived_on_dropoff_area', routeId: dropoff?.id },
    { description: 'got_out_of_the_car', routeId: dropoff?.id },
    { description: 'finish', routeId: dropoff?.id },
  ];

  return defs.map((d, index) => ({
    id: index + 1,
    booking_id: reservaId,
    booking_route_id: d.routeId || pickup?.id || 0,
    description: d.description,
    position: index + 1,
    intermediate_index: d.intermediateIndex ?? null,
    intermediate_label: d.intermediateLabel ?? null,
    started: false,
    started_at: null,
    started_lat: null,
    started_lon: null,
    evidence: [],
    finished: false,
    finished_at: null,
    finished_lat: null,
    finished_lon: null,
    created_at: now,
    updated_at: now,
  }));
}

module.exports = {
  buildDefaultCheckpoints,
};
