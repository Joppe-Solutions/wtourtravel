const cache = new Map();

function montarQuery(endereco, cidade, estado) {
  const parts = [endereco, cidade, estado, 'Brasil'].filter((p) => p && String(p).trim());
  return parts.join(', ').trim();
}

function coordsValidas(lat, lon) {
  return Number.isFinite(lat) && Number.isFinite(lon) && !(lat === 0 && lon === 0);
}

/**
 * Geocodifica endereço via Photon (Komoot) — gratuito, sem API key.
 */
async function geocodificarEndereco(endereco, cidade = null, estado = null) {
  const query = montarQuery(endereco, cidade, estado);
  if (!query) return null;

  const cacheKey = query.toLowerCase();
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=1&lang=pt`;
    const response = await fetch(url, {
      headers: { 'User-Agent': 'cadastro-sistema/1.0' },
    });
    if (!response.ok) return null;

    const data = await response.json();
    const feature = data?.features?.[0];
    if (!feature?.geometry?.coordinates) return null;

    const [lon, lat] = feature.geometry.coordinates;
    const coords = { lat: Number(lat), lon: Number(lon) };
    if (!coordsValidas(coords.lat, coords.lon)) return null;

    cache.set(cacheKey, coords);
    return coords;
  } catch {
    return null;
  }
}

async function enriquecerCoordsRota(rota) {
  if (!rota?.endereco?.trim()) return rota;
  if (coordsValidas(rota.lat, rota.lon)) return rota;

  const coords = await geocodificarEndereco(rota.endereco, rota.cidade, rota.estado);
  if (!coords) return rota;

  return { ...rota, lat: coords.lat, lon: coords.lon };
}

async function enriquecerCoordsRotas(rotas) {
  const resultado = [];
  for (const rota of rotas) {
    resultado.push(await enriquecerCoordsRota(rota));
  }
  return resultado;
}

module.exports = {
  geocodificarEndereco,
  enriquecerCoordsRota,
  enriquecerCoordsRotas,
};
