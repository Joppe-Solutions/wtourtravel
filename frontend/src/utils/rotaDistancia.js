const FATOR_RODOVIARIO = 1.35;
const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';

function haversineKm(lat1, lon1, lat2, lon2) {
  const rad = (graus) => (graus * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function polylineReta(pontos) {
  return pontos.map((p) => [p.lat, p.lon]);
}

export function calcularDistanciasTrechos(pontos) {
  if (pontos.length < 2) {
    return {
      segmentos: [],
      kmTotal: null,
      polyline: polylineReta(pontos),
      fonte: 'estimativa',
    };
  }

  const segmentos = [];
  let kmTotal = 0;

  for (let i = 0; i < pontos.length - 1; i += 1) {
    const de = pontos[i];
    const para = pontos[i + 1];
    const km = Math.round(haversineKm(de.lat, de.lon, para.lat, para.lon) * FATOR_RODOVIARIO * 10) / 10;
    const minutos = Math.max(1, Math.round((km / 40) * 60));
    segmentos.push({ de: de.rotulo, para: para.rotulo, km, minutos });
    kmTotal += km;
  }

  return {
    segmentos,
    kmTotal: Math.round(kmTotal * 10) / 10,
    polyline: polylineReta(pontos),
    fonte: 'estimativa',
  };
}

export async function calcularRotaRodoviaria(pontos) {
  if (pontos.length < 2) {
    return calcularDistanciasTrechos(pontos);
  }

  const coordString = pontos.map((p) => `${p.lon},${p.lat}`).join(';');
  const url = `${OSRM_BASE}/${coordString}?overview=full&geometries=geojson`;

  try {
    const response = await fetch(url);
    const data = await response.json();
    const route = data?.routes?.[0];
    const coordinates = route?.geometry?.coordinates;

    if (Array.isArray(coordinates) && coordinates.length > 0) {
      const polyline = coordinates.map(([lng, lat]) => [lat, lng]);
      const legs = route.legs || [];
      const segmentos = legs.map((leg, index) => ({
        de: pontos[index]?.rotulo || `Ponto ${index + 1}`,
        para: pontos[index + 1]?.rotulo || `Ponto ${index + 2}`,
        km: Math.round((leg.distance / 1000) * 10) / 10,
        minutos: Math.max(1, Math.round(leg.duration / 60)),
      }));

      return {
        segmentos,
        kmTotal: Math.round((route.distance / 1000) * 10) / 10,
        polyline,
        fonte: 'osrm',
      };
    }
  } catch {
    // fallback abaixo
  }

  return calcularDistanciasTrechos(pontos);
}

/** Calcula ida e volta separadamente — evita trecho fantasma entre destino da ida e partida da volta. */
export async function calcularRotasPorPernas(grupos) {
  const pernas = [];
  let fonte = 'estimativa';

  for (const grupo of grupos) {
    if (grupo.pontos.length < 2) continue;
    const resultado = await calcularRotaRodoviaria(grupo.pontos);
    if (resultado.fonte === 'osrm') fonte = 'osrm';
    const segmentos = resultado.segmentos.map((seg, index) => ({
      ...seg,
      perna: grupo.perna,
      dePontoIndex: index,
      paraPontoIndex: index + 1,
      dePonto: grupo.pontos[index],
      paraPonto: grupo.pontos[index + 1],
    }));
    pernas.push({
      perna: grupo.perna,
      pontos: grupo.pontos,
      polyline: resultado.polyline,
      segmentos,
      kmTotal: resultado.kmTotal,
      fonte: resultado.fonte,
    });
  }

  const segmentos = pernas.flatMap((p) => p.segmentos);
  const kmIda = pernas.find((p) => p.perna === 'ida')?.kmTotal ?? null;
  const kmVolta = pernas.find((p) => p.perna === 'volta')?.kmTotal ?? null;
  const kmTotal = Math.round(
    pernas.reduce((acc, p) => acc + (Number(p.kmTotal) || 0), 0) * 10,
  ) / 10;

  return { pernas, segmentos, kmTotal, kmIda, kmVolta, fonte };
}

export async function geocodificarEndereco(endereco) {
  const query = endereco?.trim();
  if (!query) return null;

  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=1&lang=pt`;
    const response = await fetch(url);
    const data = await response.json();
    const feature = data?.features?.[0];
    if (!feature?.geometry?.coordinates) return null;
    const [lon, lat] = feature.geometry.coordinates;
    return { lat, lon };
  } catch {
    return null;
  }
}
