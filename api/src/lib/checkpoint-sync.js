const prisma = require('../prismaClient');

const STAGE_BY_DESCRIPTION = {
  going_to_pickup_place: {
    stage: 'heading_pickup',
    label: 'Indo ao embarque',
  },
  arived_on_boarding_area: {
    stage: 'arrived_pickup',
    label: 'Chegou no embarque',
  },
  passenger_in_the_car: {
    stage: 'passenger_onboard',
    label: 'Passageiro a bordo',
  },
  going_to_intermediate_place: {
    stage: 'heading_destination',
    label: 'Indo à parada',
  },
  going_to_dropoff_place: {
    stage: 'heading_destination',
    label: 'Indo ao desembarque',
  },
  arived_on_dropoff_area: {
    stage: 'arrived_destination',
    label: 'Chegou no desembarque',
  },
  got_out_of_the_car: {
    stage: 'arrived_destination',
    label: 'Passageiro desembarcou',
  },
  finish: {
    stage: 'finished',
    label: 'Corrida finalizada',
  },
};

function parseEvidence(checkpoint) {
  const items = checkpoint?.evidence;
  if (!Array.isArray(items) || items.length === 0) return null;

  const photoUrls = items
    .map((item) => item?.url)
    .filter((url) => typeof url === 'string' && url.length > 0);

  if (!photoUrls.length) return null;
  return { photo_urls: photoUrls };
}

function resolveCoords(checkpoint, prefix) {
  const lat = checkpoint?.[`${prefix}_lat`];
  const lon = checkpoint?.[`${prefix}_lon`];
  if (lat == null || lon == null) return { lat: null, lon: null };
  const parsedLat = Number(lat);
  const parsedLon = Number(lon);
  if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLon)) {
    return { lat: null, lon: null };
  }
  return { lat: parsedLat, lon: parsedLon };
}

async function upsertReservaCheckpoint(reservaId, checkpoint) {
  let stage;
  let label;

  if (checkpoint.description === 'going_to_intermediate_place') {
    const idx = checkpoint.intermediate_index ?? checkpoint.position;
    stage = `intermediate_${idx}`;
    label = checkpoint.intermediate_label || `Parada intermediária ${idx}`;
  } else {
    const mapping = STAGE_BY_DESCRIPTION[checkpoint.description];
    if (!mapping) return;
    stage = mapping.stage;
    label = mapping.label;
  }

  const occurredAt = checkpoint.finished_at || checkpoint.started_at || null;
  const coords = checkpoint.finished
    ? resolveCoords(checkpoint, 'finished')
    : resolveCoords(checkpoint, 'started');
  const evidence = parseEvidence(checkpoint);

  const existing = await prisma.reservaCheckpoint.findFirst({
    where: { reservaId, stage },
  });

  const data = {
    label,
    occurredAt: occurredAt ? new Date(occurredAt) : null,
    source: 'mobile_app',
    lat: coords.lat,
    lon: coords.lon,
    evidence: evidence ?? undefined,
  };

  if (existing) {
    await prisma.reservaCheckpoint.update({
      where: { id: existing.id },
      data,
    });
    return;
  }

  await prisma.reservaCheckpoint.create({
    data: {
      reservaId,
      stage,
      ...data,
    },
  });
}

/**
 * Espelha checkpoints do app mobile (JSON checkpoint_state) na tabela
 * reserva_checkpoints consumida pelo painel de monitoramento web.
 */
async function syncCheckpointStateToMonitoramento(reservaId, checkpoints = []) {
  if (!Array.isArray(checkpoints) || checkpoints.length === 0) return;

  for (const checkpoint of checkpoints) {
    if (!checkpoint?.description) continue;
    if (!checkpoint.started && !checkpoint.finished) continue;
    // eslint-disable-next-line no-await-in-loop
    await upsertReservaCheckpoint(reservaId, checkpoint);
  }
}

module.exports = {
  STAGE_BY_DESCRIPTION,
  syncCheckpointStateToMonitoramento,
};
