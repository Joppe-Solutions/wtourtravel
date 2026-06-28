function findComponent(components, type) {
  return components.find((c) => c.types?.includes(type));
}

function longName(component) {
  return component?.longText ?? component?.long_name ?? '';
}

function shortName(component) {
  return component?.shortText ?? component?.short_name ?? '';
}

export function parsePlacesApiPlace(place) {
  const formatted = place?.formattedAddress?.trim() || '';
  const displayName = place?.displayName?.text?.trim() || '';
  const components = place?.addressComponents ?? [];

  const locality = findComponent(components, 'locality')
    || findComponent(components, 'postal_town')
    || findComponent(components, 'administrative_area_level_2')
    || findComponent(components, 'sublocality');

  const state = findComponent(components, 'administrative_area_level_1');
  const route = findComponent(components, 'route');
  const streetNumber = findComponent(components, 'street_number');

  const streetLine = [longName(route), longName(streetNumber)].filter(Boolean).join(', ');
  const city = longName(locality) || null;
  const stateCode = shortName(state) || longName(state) || null;
  const label = displayName && formatted && !formatted.includes(displayName)
    ? `${displayName} — ${formatted}`
    : formatted || displayName || streetLine;

  const lat = place?.location?.latitude;
  const lon = place?.location?.longitude;

  return {
    label: label || streetLine || displayName,
    city,
    state: stateCode,
    lat: typeof lat === 'number' && Number.isFinite(lat) ? lat : null,
    lon: typeof lon === 'number' && Number.isFinite(lon) ? lon : null,
  };
}

export function enderecoFromPlace(parsed) {
  return {
    endereco: parsed.label || '',
    cidade: parsed.city || '',
    estado: parsed.state || '',
    lat: parsed.lat,
    lon: parsed.lon,
  };
}
