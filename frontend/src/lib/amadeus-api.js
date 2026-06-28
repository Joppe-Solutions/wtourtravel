import {
  buildFlightCode,
  formatDateTimeLocal,
  formatIsoDurationLabel,
  getCarrierName,
  parseFlightCode,
  parseIsoDurationMinutes,
} from './flight-code';

function findTiming(point, kind) {
  const timings = kind === 'departure' ? point?.departure?.timings : point?.arrival?.timings;
  return timings?.find((timing) => timing.qualifier === (kind === 'departure' ? 'STD' : 'STA')) ?? timings?.[0];
}

function extractDelayMinutes(departureTiming, arrivalTiming) {
  const candidates = [
    departureTiming?.delays?.[0]?.duration,
    arrivalTiming?.delays?.[0]?.duration,
  ];
  for (const duration of candidates) {
    const minutes = parseIsoDurationMinutes(duration ?? null);
    if (minutes !== null) return minutes;
  }
  return null;
}

function resolveFlightStatus(delayMinutes, hasSchedule) {
  if (delayMinutes === null) {
    if (hasSchedule) return { status: 'on_time', statusLabel: 'Programado' };
    return { status: 'unknown', statusLabel: 'Status indisponível' };
  }
  if (delayMinutes > 15) return { status: 'delayed', statusLabel: `Atrasado ${delayMinutes} min` };
  if (delayMinutes < -5) return { status: 'on_time', statusLabel: `Antecipado ${Math.abs(delayMinutes)} min` };
  return { status: 'on_time', statusLabel: 'No horário' };
}

function buildFlightRoute(flight) {
  const mappedLegs = (flight.legs ?? [])
    .map((leg) => {
      const origin = leg.boardPointIataCode?.trim().toUpperCase();
      const destination = leg.offPointIataCode?.trim().toUpperCase();
      if (!origin || !destination || origin === destination) return null;
      return {
        origin,
        destination,
        duration: leg.scheduledLegDuration ?? null,
        durationLabel: formatIsoDurationLabel(leg.scheduledLegDuration),
      };
    })
    .filter(Boolean);

  if (mappedLegs.length > 0) {
    const route = [mappedLegs[0].origin, ...mappedLegs.map((leg) => leg.destination)];
    return {
      route,
      stops: route.slice(1, -1),
      legs: mappedLegs,
      origin: route[0],
      destination: route[route.length - 1],
    };
  }

  const flightPoints = (flight.flightPoints ?? [])
    .map((point) => point.iataCode?.trim().toUpperCase())
    .filter(Boolean);

  if (flightPoints.length >= 2) {
    return {
      route: flightPoints,
      stops: flightPoints.slice(1, -1),
      legs: [],
      origin: flightPoints[0],
      destination: flightPoints[flightPoints.length - 1],
    };
  }

  const origin = flight.segments?.[0]?.boardPointIataCode ?? '-';
  const destination = flight.segments?.[flight.segments.length - 1]?.offPointIataCode
    ?? flight.segments?.[0]?.offPointIataCode
    ?? '-';

  return { route: [origin, destination], stops: [], legs: [], origin, destination };
}

function estimateArrivalFromDeparture(departureIso, legDuration) {
  const minutes = parseIsoDurationMinutes(legDuration);
  if (minutes === null) return null;
  const departure = new Date(departureIso);
  if (Number.isNaN(departure.getTime())) return null;
  departure.setMinutes(departure.getMinutes() + minutes);
  return formatDateTimeLocal(departure.toISOString());
}

export function scopeFlightLookupToAirport(result, airportCode) {
  const code = airportCode?.trim().toUpperCase();
  if (!code) return { ...result, scopeAirport: null, segmentScoped: false };

  const routeIndex = result.route.findIndex((point) => point.toUpperCase() === code);
  if (routeIndex < 0) return { ...result, scopeAirport: code };

  const scopedRoute = result.route.slice(0, routeIndex + 1);
  const scopedLegs = result.legs.filter((leg) => {
    const destinationIndex = result.route.indexOf(leg.destination);
    return destinationIndex > 0 && destinationIndex <= routeIndex;
  });

  const scopedDestination = scopedRoute[scopedRoute.length - 1];
  const isTruncated = scopedDestination !== result.destination;

  let arrivalTime = result.arrivalTime;
  let arrivalTerminal = result.arrivalTerminal;

  if (isTruncated) {
    arrivalTime = estimateArrivalFromDeparture(
      result.departureTime ?? '',
      scopedLegs[scopedLegs.length - 1]?.duration ?? null,
    );
    arrivalTerminal = null;
  }

  const scopedDurationMinutes = scopedLegs.reduce(
    (total, leg) => total + (parseIsoDurationMinutes(leg.duration) ?? 0),
    0,
  );

  let duration = result.duration;
  if (scopedDurationMinutes > 0) {
    const hours = Math.floor(scopedDurationMinutes / 60);
    const minutes = scopedDurationMinutes % 60;
    duration = hours && minutes ? `PT${hours}H${minutes}M` : hours ? `PT${hours}H` : `PT${minutes}M`;
  }

  return {
    ...result,
    origin: scopedRoute[0] ?? result.origin,
    destination: scopedDestination,
    route: scopedRoute,
    stops: scopedRoute.slice(1, -1),
    legs: scopedLegs,
    arrivalTime,
    arrivalTerminal,
    scopeAirport: code,
    segmentScoped: isTruncated,
    duration,
  };
}

export function mapAmadeusFlightResponse(payload, parsed, scheduledDepartureDate) {
  const flight = payload.data?.[0];
  if (!flight) return null;

  const { route, stops, legs, origin, destination } = buildFlightRoute(flight);
  const originPoint = flight.flightPoints?.find((point) => point.iataCode?.toUpperCase() === origin)
    ?? flight.flightPoints?.[0];
  const destinationPoint = [...(flight.flightPoints ?? [])]
    .reverse()
    .find((point) => point.iataCode?.toUpperCase() === destination)
    ?? flight.flightPoints?.[flight.flightPoints.length - 1];
  const departureTiming = findTiming(originPoint, 'departure');
  const arrivalTiming = findTiming(destinationPoint, 'arrival');
  const hasSchedule = Boolean(departureTiming?.value || arrivalTiming?.value);
  const delayMinutes = extractDelayMinutes(departureTiming, arrivalTiming);
  const { status, statusLabel } = resolveFlightStatus(delayMinutes, hasSchedule);

  const carrierCode = flight.flightDesignator?.carrierCode ?? parsed.carrierCode;
  const flightNumber = String(flight.flightDesignator?.flightNumber ?? parsed.flightNumber);
  const airline = getCarrierName(carrierCode) ?? carrierCode;

  return {
    carrierCode,
    flightNumber,
    flightCode: `${carrierCode}-${flightNumber}`,
    airline,
    scheduledDepartureDate: flight.scheduledDepartureDate ?? scheduledDepartureDate,
    origin,
    destination,
    route,
    stops,
    legs,
    departureTime: departureTiming?.value ? formatDateTimeLocal(departureTiming.value) : null,
    arrivalTime: arrivalTiming?.value ? formatDateTimeLocal(arrivalTiming.value) : null,
    departureTerminal: originPoint?.departure?.terminal?.code ?? null,
    departureGate: originPoint?.departure?.gate?.mainGate ?? null,
    arrivalTerminal: destinationPoint?.arrival?.terminal?.code ?? null,
    delayMinutes,
    status,
    statusLabel,
    duration: flight.segments?.[0]?.scheduledSegmentDuration ?? null,
    scopeAirport: null,
    segmentScoped: false,
  };
}

export async function lookupFlightStatus(params) {
  const query = new URLSearchParams({
    carrierCode: params.carrierCode,
    flightNumber: params.flightNumber,
    scheduledDepartureDate: params.scheduledDepartureDate,
  });

  const response = await fetch(`/amadeus-api/flight-status?${query.toString()}`);
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || 'Não foi possível consultar o voo.');
  }

  return payload;
}

export async function fetchFlightLookupResult(params) {
  const parsed = parseFlightCode(params.flightCode);
  if (!parsed) throw new Error('Informe o voo no formato LA-3321 ou CM-873.');

  const payload = await lookupFlightStatus({
    carrierCode: parsed.carrierCode,
    flightNumber: parsed.flightNumber,
    scheduledDepartureDate: params.scheduledDepartureDate,
  });

  const mapped = mapAmadeusFlightResponse(payload, parsed, params.scheduledDepartureDate);
  if (!mapped) throw new Error('Nenhum voo encontrado para essa data e código.');

  return mapped;
}
