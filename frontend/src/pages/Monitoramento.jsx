/**
 * Monitoramento.jsx
 *
 * Página de monitoramento de Transfer.
 * Adapta a MonitoringPage da aplicação de origem para o stack
 * desta aplicação: JavaScript, Leaflet via CDN, api.js, Tailwind + CSS customizado.
 *
 * Adicione ao App.jsx:
 *   import Monitoramento from './pages/Monitoramento';
 *   <Route path="/monitoramento" element={<Monitoramento />} />
 *
 * Adicione ao Sidebar.jsx (dentro do grupo "Roteiros" ou "Administrativo"):
 *   { caminho: '/monitoramento', rotulo: 'Monitoramento', icone: 'fa-satellite-dish' }
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { listar, atualizarMonitoramentoCheckpoint } from '../api';
import EvidenceThumb, { collectEvidenceUrls } from '../components/monitoramento/EvidenceThumb';
import { calcularRotaRodoviaria } from '../utils/rotaDistancia';
import './Monitoramento.css';

// ---------------------------------------------------------------------------
// Constantes
// ---------------------------------------------------------------------------

const REFRESH_INTERVAL_MS = 45_000;

const BOOKING_MAP_COLORS = [
  '#2563eb', '#7c3aed', '#059669', '#ea580c', '#db2777', '#0891b2',
];

const STATUS_LABELS = {
  scheduled:   'Agendada',
  in_progress: 'Em andamento',
  delayed:     'Atrasada',
  finished:    'Finalizada',
  no_show:     'No-show',
  canceled:    'Cancelada',
};

const STATUS_CLASS = {
  scheduled:   'mon-status-scheduled',
  in_progress: 'mon-status-in-progress',
  delayed:     'mon-status-delayed',
  finished:    'mon-status-finished',
  no_show:     'mon-status-delayed',
  canceled:    'mon-status-scheduled',
};

const FILTER_LABELS = {
  all:         'Todas',
  scheduled:   'Agendadas',
  in_progress: 'Em andamento',
  delayed:     'Atrasadas',
  finished:    'Finalizadas',
  no_show:     'No-show',
  canceled:    'Canceladas',
  issues:      'Com alerta',
  problems:    'Problemas',
};

const GPS_STAGES = [
  'heading_pickup', 'arrived_pickup', 'passenger_onboard',
  'heading_destination', 'arrived_destination', 'finished',
];

function isGpsStage(stage) {
  return GPS_STAGES.includes(stage) || (typeof stage === 'string' && stage.startsWith('intermediate_'));
}

// ---------------------------------------------------------------------------
// Utilitários puros (sem dependências de componente)
// ---------------------------------------------------------------------------

// ReservaOperacional guarda a data/hora em rotas[grupoRota=pickup].horarioEmbarque
// O campo dataHora no nível raiz pode ser null.
function getPickupTime(transfer) {
  const pickup = (transfer.rotas || []).find((r) => r.grupoRota === 'pickup');
  const raw = pickup?.horarioEmbarque || transfer.dataHora;
  if (!raw) return null;
  return new Date(raw);
}

function formatDateInput(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateLabel(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(new Date(y, m - 1, d));
}

function formatTime(isoString) {
  if (!isoString) return '–';
  return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date(isoString));
}

function formatDateTime(isoString) {
  if (!isoString) return 'Pendente';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(isoString));
}

function getBookingMapColor(index) {
  return BOOKING_MAP_COLORS[(index - 1) % BOOKING_MAP_COLORS.length];
}

// Retorna se um transfer acontece na data selecionada
function isTransferOnDate(transfer, dateStr) {
  const pickupTime = getPickupTime(transfer);
  if (!pickupTime) return false;
  return formatDateInput(pickupTime) === dateStr;
}

// Status calculado em runtime (mesma lógica da aplicação de origem)
function getTripStatus(transfer) {
  if (transfer.status === 'finished') return 'finished';
  if (transfer.status === 'no_show') return 'no_show';
  if (transfer.status === 'canceled' || transfer.status === 'cancelled') return 'canceled';
  if (transfer.status === 'in_progress') return 'in_progress';

  const pickupTime = getPickupTime(transfer);

  const progressed = (transfer.checkpoints || []).some(
    (cp) => cp.occurredAt && isGpsStage(cp.stage),
  );
  if (progressed) return 'in_progress';

  if (!pickupTime || pickupTime.getTime() <= Date.now()) return 'delayed';

  return 'scheduled';
}

function getTripAlerts(transfer) {
  const alerts = [];
  const status = getTripStatus(transfer);
  const arrivedPickup = (transfer.checkpoints || []).some(
    (cp) => cp.stage === 'arrived_pickup' && cp.occurredAt,
  );

  if (status === 'delayed' && !arrivedPickup) {
    alerts.push({
      id: 'pickup-delayed',
      message: 'Horário de embarque passou sem confirmação no local',
    });
  }

  if (status === 'in_progress') {
    const lastGps = getLastGpsCheckpoint(transfer);
    if (lastGps?.occurredAt) {
      const minutesSince = (Date.now() - new Date(lastGps.occurredAt).getTime()) / 60_000;
      if (minutesSince > 20) {
        alerts.push({ id: 'stale-gps', message: 'Sem atualização de GPS há mais de 20 minutos' });
      }
    }
  }

  return alerts;
}

function getLastGpsCheckpoint(transfer) {
  return [...(transfer.checkpoints || [])]
    .filter((cp) => cp.occurredAt && cp.source === 'mobile_app' && typeof cp.lat === 'number' && isGpsStage(cp.stage))
    .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())[0] ?? null;
}

function getCheckpointTrajectory(transfer) {
  return [...(transfer.checkpoints || [])]
    .filter((cp) => cp.occurredAt && typeof cp.lat === 'number' && typeof cp.lon === 'number')
    .sort((a, b) => new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime())
    .map((cp) => [cp.lat, cp.lon]);
}

function listDriversForDate(transfers, dateStr) {
  const drivers = new Map();
  for (const t of transfers) {
    const status = getTripStatus(t);
    if (!['scheduled', 'in_progress', 'delayed', 'finished', 'no_show', 'canceled'].includes(status)) continue;
    if (!t.motoristaId) continue;
    if (!isTransferOnDate(t, dateStr)) continue;

    const existing = drivers.get(t.motoristaId);
    if (existing) { existing.count += 1; continue; }
    drivers.set(t.motoristaId, {
      id: t.motoristaId,
      name: t.motorista?.nome ?? `Motorista #${t.motoristaId}`,
      count: 1,
    });
  }
  return [...drivers.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

function filterTransfersForDay(transfers, dateStr, driverId) {
  return transfers
    .filter((t) => {
      const status = getTripStatus(t);
      if (!['scheduled', 'in_progress', 'delayed', 'finished', 'no_show', 'canceled'].includes(status)) return false;
      if (!t.motoristaId) return false;
      if (driverId !== null && t.motoristaId !== driverId) return false;
      return isTransferOnDate(t, dateStr);
    })
    .sort((a, b) => {
      const ta = new Date(a.dataHora).getTime();
      const tb = new Date(b.dataHora).getTime();
      return ta !== tb ? ta - tb : a.id - b.id;
    });
}

function filterByStatusFilter(transfers, statusFilter) {
  if (statusFilter === 'all') return transfers;
  if (statusFilter === 'issues') {
    return transfers.filter(
      (t) => getTripStatus(t) === 'delayed' || getTripAlerts(t).length > 0,
    );
  }
  if (statusFilter === 'problems') {
    return transfers.filter((t) => ['no_show', 'canceled', 'delayed'].includes(getTripStatus(t))
      || getTripAlerts(t).length > 0);
  }
  return transfers.filter((t) => getTripStatus(t) === statusFilter);
}

function countByStatus(transfers) {
  return {
    all:         transfers.length,
    scheduled:   transfers.filter((t) => getTripStatus(t) === 'scheduled').length,
    in_progress: transfers.filter((t) => getTripStatus(t) === 'in_progress').length,
    delayed:     transfers.filter((t) => getTripStatus(t) === 'delayed').length,
    finished:    transfers.filter((t) => getTripStatus(t) === 'finished').length,
    no_show:     transfers.filter((t) => getTripStatus(t) === 'no_show').length,
    canceled:    transfers.filter((t) => getTripStatus(t) === 'canceled').length,
    issues:      filterByStatusFilter(transfers, 'issues').length,
    problems:    filterByStatusFilter(transfers, 'problems').length,
  };
}

function detectNewCheckpoints(transfers, snapshot) {
  const events = [];
  for (const t of transfers) {
    const last = getLastGpsCheckpoint(t);
    const key = last?.occurredAt ? `${last.stage}:${last.occurredAt}` : '';
    const prev = snapshot.get(t.id);
    if (prev && key && prev !== key && last) {
      events.push({ transfer: t, checkpoint: last });
    }
    snapshot.set(t.id, key);
  }
  return events;
}

// ---------------------------------------------------------------------------
// Geocodificação via Nominatim (mesma abordagem do Transfer.jsx existente)
// ---------------------------------------------------------------------------

const geocodeCache = new Map();

async function geocode(address) {
  if (!address) return null;
  if (geocodeCache.has(address)) return geocodeCache.get(address);
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`,
      { headers: { 'Accept-Language': 'pt-BR' } },
    );
    const data = await res.json();
    if (data[0]) {
      const coords = [parseFloat(data[0].lat), parseFloat(data[0].lon)];
      geocodeCache.set(address, coords);
      return coords;
    }
  } catch {}
  return null;
}

async function resolveTransferWaypoints(transfer) {
  const waypoints = [];

  const rotas = [...(transfer.rotas || [])].sort((a, b) => {
    const order = { pickup: 0, stopping_point: 1, dropoff: 2 };
    const ga = order[a.grupoRota] ?? 9;
    const gb = order[b.grupoRota] ?? 9;
    if (ga !== gb) return ga - gb;
    return (a.ordem ?? 0) - (b.ordem ?? 0);
  });

  let stopIndex = 0;
  for (const rota of rotas) {
    if (!['pickup', 'stopping_point', 'dropoff'].includes(rota.grupoRota)) continue;
    const label = rota.grupoRota === 'pickup'  ? 'Embarque'
                : rota.grupoRota === 'dropoff' ? 'Desembarque'
                :                                `Parada ${stopIndex + 1}`;
    if (rota.grupoRota === 'stopping_point') stopIndex++;
    const address = [rota.endereco, rota.cidade, rota.estado].filter(Boolean).join(', ');
    if (rota.lat != null && rota.lon != null) {
      waypoints.push({ lat: Number(rota.lat), lon: Number(rota.lon), label, address, type: rota.grupoRota, rotulo: label });
    } else if (address) {
      const coords = await geocode(address);
      if (coords) waypoints.push({ lat: coords[0], lon: coords[1], label, address, type: rota.grupoRota, rotulo: label });
    }
  }

  return waypoints;
}

async function resolveTransferPolyline(waypoints) {
  if (waypoints.length < 2) return [];
  const resultado = await calcularRotaRodoviaria(waypoints);
  return resultado.polyline;
}

// ---------------------------------------------------------------------------
// Toast simples (substitui o hook useToast da aplicação de origem)
// ---------------------------------------------------------------------------

function Toast({ messages, onDismiss }) {
  return (
    <div className="mon-toast-container">
      {messages.map((msg) => (
        <div key={msg.id} className="mon-toast" onClick={() => onDismiss(msg.id)}>
          <i className="fas fa-map-marker-alt"></i>
          <span>{msg.text}</span>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Componente do mapa Leaflet (baseado no MonitoringDayMap da origem,
// adaptado para Leaflet via CDN — padrão já usado no Transfer.jsx)
// ---------------------------------------------------------------------------

function MonitoringMap({
  dayTransfers,
  waypointsByTransfer,
  polylinesByTransfer,
  trajectories,
  driverPositions,
  selectedIds,
  onOpenTransfer,
  loading,
  error,
}) {
  const mapRef = useRef(null);
  const instanceRef = useRef(null);
  const layersRef = useRef([]);

  // Inicializa o mapa uma única vez
  useEffect(() => {
    function init() {
      if (!mapRef.current || instanceRef.current || !window.L) return;
      instanceRef.current = window.L.map(mapRef.current, { zoomControl: false })
        .setView([-22.9068, -43.1729], 11);

      window.L.tileLayer(
        'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
        {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        },
      ).addTo(instanceRef.current);

      window.L.control.zoom({ position: 'bottomleft' }).addTo(instanceRef.current);
    }

    if (!window.L) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = init;
      document.head.appendChild(script);
    } else {
      init();
    }

    return () => {
      if (instanceRef.current) {
        instanceRef.current.remove();
        instanceRef.current = null;
      }
    };
  }, []);

  // Re-renderiza marcadores/polylines quando os dados mudam
  useEffect(() => {
    const map = instanceRef.current;
    if (!map || !window.L || loading) return;

    // Remove camadas anteriores
    for (const layer of layersRef.current) {
      try { map.removeLayer(layer); } catch {}
    }
    layersRef.current = [];

    const allPoints = [];
    const sel = new Set(selectedIds);

    // --- Polylines de rota via OSRM (com fallback para linha reta) ---
    dayTransfers.forEach((t, idx) => {
      const color = getBookingMapColor(idx + 1);
      const muted = sel.size > 0 && !sel.has(t.id);
      const wps = waypointsByTransfer.get(t.id) ?? [];
      if (wps.length < 2) return;

      // Usa polyline do OSRM se disponível, senão linha reta entre waypoints
      const osrmPoly = polylinesByTransfer?.get(t.id);
      const coords = (osrmPoly && osrmPoly.length >= 2)
        ? osrmPoly
        : wps.map((w) => [w.lat, w.lon]);

      const line = window.L.polyline(coords, {
        color: muted ? '#cbd5e1' : color,
        weight: sel.has(t.id) ? 6 : 4,
        opacity: muted ? 0.3 : 0.7,
        interactive: false,
      });
      map.addLayer(line);
      layersRef.current.push(line);
      allPoints.push(...wps.map((w) => [w.lat, w.lon]));
    });

    // --- Trajetos GPS reais ---
    trajectories.forEach((traj) => {
      if (traj.points.length < 2) return;
      const muted = sel.size > 0 && !sel.has(traj.transferId);
      const line = window.L.polyline(traj.points, {
        color: muted ? '#cbd5e1' : traj.color,
        weight: sel.has(traj.transferId) ? 4 : 3,
        opacity: muted ? 0.25 : 0.6,
        interactive: false,
      });
      map.addLayer(line);
      layersRef.current.push(line);
      allPoints.push(...traj.points);
    });

    // --- Marcadores de waypoints ---
    dayTransfers.forEach((t, idx) => {
      const color = getBookingMapColor(idx + 1);
      const muted = sel.size > 0 && !sel.has(t.id);
      const wps = waypointsByTransfer.get(t.id) ?? [];

      wps.forEach((wp, wpIdx) => {
        const markerLabel = wpIdx === 0 ? `${idx + 1}A`
          : wpIdx === wps.length - 1 ? `${idx + 1}B`
          : `${idx + 1}P${wpIdx}`;

        const bg      = sel.has(t.id) ? color : '#ffffff';
        const txtColor = sel.has(t.id) ? '#ffffff' : muted ? '#94a3b8' : color;
        const border  = muted ? '#cbd5e1' : color;
        const scale   = sel.has(t.id) ? 'transform:scale(1.06)' : muted ? 'transform:scale(0.94)' : '';

        const icon = window.L.divIcon({
          className: '',
          html: `<span class="mon-map-marker" style="border-color:${border};background:${bg};${scale}">
                   <strong style="color:${txtColor};font-size:0.66rem;font-weight:800">${markerLabel}</strong>
                 </span>`,
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        });

        const marker = window.L.marker([wp.lat, wp.lon], {
          icon,
          zIndexOffset: sel.has(t.id) ? 1000 : 0,
        });

        marker.bindPopup(`
          <div class="mon-popup">
            <strong>${markerLabel} · ${wp.label}</strong>
            <p>${t.passageiro?.nome ?? '–'} · ${formatTime(getPickupTime(t)?.toISOString())}</p>
            <p class="mon-popup-address">${wp.address}</p>
            ${onOpenTransfer
              ? `<button class="mon-popup-link" data-id="${t.id}">
                   <i class="fas fa-external-link-alt"></i> Abrir transfer
                 </button>`
              : ''}
          </div>
        `, { className: 'mon-leaflet-popup' });

        marker.on('popupopen', () => {
          const btn = document.querySelector(`.mon-popup-link[data-id="${t.id}"]`);
          if (btn) btn.addEventListener('click', () => onOpenTransfer?.(t.id));
        });

        map.addLayer(marker);
        layersRef.current.push(marker);
        allPoints.push([wp.lat, wp.lon]);
      });
    });

    // --- Posições em tempo real dos motoristas ---
    driverPositions.forEach((pos) => {
      const muted = sel.size > 0 && !sel.has(pos.transferId);

      const icon = window.L.divIcon({
        className: '',
        html: `<span class="mon-driver-marker ${muted ? 'mon-driver-marker-muted' : ''}"
                     style="border-color:${muted ? '#cbd5e1' : pos.color}"></span>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const marker = window.L.marker([pos.lat, pos.lon], {
        icon,
        zIndexOffset: muted ? 0 : 900,
      });
      marker.bindPopup(`
        <div class="mon-popup">
          <strong>Posição atual · ${pos.driverName}${pos.isLive ? ' · ao vivo' : ''}</strong>
          <p>${pos.transferCode} · ${pos.label}</p>
          <p>Atualizado às ${formatTime(pos.occurredAt)}</p>
        </div>
      `, { className: 'mon-leaflet-popup' });

      map.addLayer(marker);
      layersRef.current.push(marker);
      allPoints.push([pos.lat, pos.lon]);
    });

    // Ajusta bounds
    if (allPoints.length > 1) {
      map.fitBounds(window.L.latLngBounds(allPoints), { padding: [48, 48] });
    } else if (allPoints.length === 1) {
      map.setView(allPoints[0], 13);
    }

    // Força resize após render
    setTimeout(() => map.invalidateSize(), 120);
  }, [dayTransfers, waypointsByTransfer, trajectories, driverPositions, selectedIds, loading, onOpenTransfer]);

  return (
    <div className="mon-map-panel">
      {loading
        ? <p className="mon-map-overlay">Montando itinerário…</p>
        : error
          ? <p className="mon-map-overlay mon-map-overlay-error">{error}</p>
          : (!loading && dayTransfers.length === 0)
            ? <p className="mon-map-overlay">Nenhum ponto para exibir no mapa.</p>
            : null}
      <div ref={mapRef} className="mon-map" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------

export default function Monitoramento() {
  const snapshotRef = useRef(new Map());
  const trackingReadyRef = useRef(false);

  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [lastLoadedAt, setLastLoadedAt] = useState(null);

  const [selectedDate, setSelectedDate] = useState(() => formatDateInput(new Date()));
  const [selectedDriverId, setSelectedDriverId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);
  const [detailTransfer, setDetailTransfer] = useState(null);

  const [waypointsByTransfer, setWaypointsByTransfer] = useState(new Map());
  const [polylinesByTransfer, setPolylinesByTransfer] = useState(new Map());
  const [mapLoading, setMapLoading] = useState(false);
  const [mapError, setMapError] = useState(null);

  const [toasts, setToasts] = useState([]);
  const [livePositions, setLivePositions] = useState([]);
  const [evidenceModal, setEvidenceModal] = useState({ urls: [], index: 0 });
  const [editCheckpoint, setEditCheckpoint] = useState(null);
  const [salvandoCheckpoint, setSalvandoCheckpoint] = useState(false);

  // --- Toast helpers ---
  const showToast = useCallback((text) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, text }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const abrirEvidencias = useCallback((urls, index = 0) => {
    if (!urls?.length) return;
    setEvidenceModal({ urls, index });
  }, []);

  // --- Carga de dados ---
  const loadTransfers = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else { setLoading(true); setLoadError(null); }

    try {
      const data = await listar('monitoramento/transfers');
      setTransfers(data);
      setLastLoadedAt(new Date());

      if (trackingReadyRef.current) {
        const events = detectNewCheckpoints(data, snapshotRef.current);
        for (const ev of events) {
          showToast(`${ev.transfer.passageiro?.nome ?? `#${ev.transfer.id}`}: ${ev.checkpoint.label}`);
        }
      } else {
        detectNewCheckpoints(data, snapshotRef.current);
        trackingReadyRef.current = true;
      }
    } catch {
      if (!silent) setLoadError('Não foi possível carregar os transfers.');
    } finally {
      if (silent) setRefreshing(false);
      else setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { loadTransfers(); }, [loadTransfers]);

  const loadLivePositions = useCallback(async () => {
    try {
      const data = await listar('monitoramento/live-positions');
      setLivePositions(Array.isArray(data) ? data : []);
    } catch {
      // Mantém última posição conhecida em falhas pontuais de rede
    }
  }, []);

  useEffect(() => {
    void loadLivePositions();
    const timer = window.setInterval(loadLivePositions, REFRESH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [loadLivePositions]);

  useEffect(() => {
    const timer = window.setInterval(() => loadTransfers(true), REFRESH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [loadTransfers]);

  // --- Derivações de dados ---
  const drivers = useMemo(() => listDriversForDate(transfers, selectedDate), [transfers, selectedDate]);

  useEffect(() => {
    if (selectedDriverId != null && drivers.some((d) => d.id === selectedDriverId)) return;
    setSelectedDriverId(drivers[0]?.id ?? null);
  }, [drivers, selectedDriverId]);

  const dayTransfers = useMemo(
    () => selectedDriverId != null
      ? filterTransfersForDay(transfers, selectedDate, selectedDriverId)
      : [],
    [transfers, selectedDate, selectedDriverId],
  );

  const filteredTransfers = useMemo(
    () => filterByStatusFilter(dayTransfers, statusFilter),
    [dayTransfers, statusFilter],
  );

  const statusCounts = useMemo(() => countByStatus(dayTransfers), [dayTransfers]);

  useEffect(() => {
    setSelectedIds((cur) => cur.filter((id) => filteredTransfers.some((t) => t.id === id)));
  }, [filteredTransfers]);

  // --- Mapa: resolve waypoints por geocodificação ---
  useEffect(() => {
    let cancelled = false;

    async function loadMap() {
      if (dayTransfers.length === 0) {
        setWaypointsByTransfer(new Map());
        setMapError(null);
        setMapLoading(false);
        return;
      }

      setMapLoading(true);
      setMapError(null);

      try {
        const wpMap = new Map();
        const polyMap = new Map();
        for (const t of dayTransfers) {
          if (cancelled) return;
          const wps = await resolveTransferWaypoints(t);
          wpMap.set(t.id, wps);
          const poly = await resolveTransferPolyline(wps);
          polyMap.set(t.id, poly);
        }
        if (!cancelled) {
          setWaypointsByTransfer(wpMap);
          setPolylinesByTransfer(polyMap);
        }
      } catch {
        if (!cancelled) setMapError('Falha ao montar o itinerário no mapa.');
      } finally {
        if (!cancelled) setMapLoading(false);
      }
    }

    void loadMap();
    return () => { cancelled = true; };
  }, [dayTransfers]);

  // --- Trajetórias GPS ---
  const trajectories = useMemo(() => {
    const source = selectedIds.length > 0
      ? dayTransfers.filter((t) => selectedIds.includes(t.id))
      : dayTransfers.filter((t) => {
          const s = getTripStatus(t);
          return s === 'in_progress' || s === 'delayed';
        });

    return source
      .map((t, i) => ({
        transferId: t.id,
        transferIndex: dayTransfers.findIndex((x) => x.id === t.id) + 1,
        points: getCheckpointTrajectory(t),
        color: getBookingMapColor(dayTransfers.findIndex((x) => x.id === t.id) + 1),
      }))
      .filter((traj) => traj.points.length >= 2);
  }, [dayTransfers, selectedIds]);

  // --- Posições em tempo real (GPS ao vivo do app + fallback checkpoint) ---
  const driverPositions = useMemo(() => {
    const liveByDriver = new Map();
    for (const p of livePositions) {
      if (p?.motoristaId != null) liveByDriver.set(p.motoristaId, p);
    }

    const positions = new Map();
    for (const t of dayTransfers) {
      if (!t.motoristaId) continue;
      const s = getTripStatus(t);
      if (s !== 'in_progress' && s !== 'delayed') continue;

      const live = liveByDriver.get(t.motoristaId);
      const cp = getLastGpsCheckpoint(t);
      const idx = dayTransfers.findIndex((x) => x.id === t.id) + 1;

      const liveIsFresh =
        live?.lat != null &&
        live?.lon != null &&
        live?.atualizadoEm &&
        (!cp?.occurredAt || new Date(live.atualizadoEm) >= new Date(cp.occurredAt));

      if (liveIsFresh) {
        const existing = positions.get(t.motoristaId);
        if (existing && new Date(existing.occurredAt) >= new Date(live.atualizadoEm)) continue;
        positions.set(t.motoristaId, {
          driverId: t.motoristaId,
          driverName: live.motorista?.nome ?? t.motorista?.nome ?? `Motorista #${t.motoristaId}`,
          transferId: live.reservaId ?? t.id,
          transferCode: `#${live.reservaId ?? t.id}`,
          lat: live.lat,
          lon: live.lon,
          label: 'Posição ao vivo',
          occurredAt: live.atualizadoEm,
          color: getBookingMapColor(idx),
          isLive: true,
        });
        continue;
      }

      if (!cp?.occurredAt) continue;
      const existing = positions.get(t.motoristaId);
      if (existing && new Date(existing.occurredAt) >= new Date(cp.occurredAt)) continue;
      positions.set(t.motoristaId, {
        driverId: t.motoristaId,
        driverName: t.motorista?.nome ?? `Motorista #${t.motoristaId}`,
        transferId: t.id,
        transferCode: `#${t.id}`,
        lat: cp.lat,
        lon: cp.lon,
        label: cp.label,
        occurredAt: cp.occurredAt,
        color: getBookingMapColor(idx),
        isLive: false,
      });
    }
    return [...positions.values()];
  }, [dayTransfers, livePositions]);

  // --- Transfer selecionado (exibe timeline de checkpoints) ---
  const selectedTransfer = useMemo(() => {
    if (selectedIds.length !== 1) return null;
    return dayTransfers.find((t) => t.id === selectedIds[0]) ?? null;
  }, [dayTransfers, selectedIds]);

  const hasRealCheckpoints = useMemo(
    () => selectedTransfer?.checkpoints?.some(
      (cp) => cp.occurredAt && cp.source === 'mobile_app',
    ) ?? false,
    [selectedTransfer],
  );

  async function salvarCheckpointEditado() {
    if (!editCheckpoint?.transferId) return;
    try {
      setSalvandoCheckpoint(true);
      const atualizado = await atualizarMonitoramentoCheckpoint(
        editCheckpoint.transferId,
        editCheckpoint.id,
        {
          label: editCheckpoint.label,
          occurredAt: editCheckpoint.occurredAt || null,
          lat: editCheckpoint.lat !== '' && editCheckpoint.lat != null ? Number(editCheckpoint.lat) : null,
          lon: editCheckpoint.lon !== '' && editCheckpoint.lon != null ? Number(editCheckpoint.lon) : null,
        },
      );
      setTransfers((prev) => prev.map((t) => {
        if (t.id !== editCheckpoint.transferId) return t;
        return {
          ...t,
          checkpoints: (t.checkpoints || []).map((cp) => (cp.id === atualizado.id ? atualizado : cp)),
        };
      }));
      setEditCheckpoint(null);
      showToast('Checkpoint atualizado');
    } catch (e) {
      showToast(e.message || 'Erro ao salvar checkpoint');
    } finally {
      setSalvandoCheckpoint(false);
    }
  }

  // --- Ações de seleção ---
  function toggleSelection(id) {
    setSelectedIds((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
    );
  }

  function selectAll() { setSelectedIds(filteredTransfers.map((t) => t.id)); }
  function clearAll()  { setSelectedIds([]); }

  async function handleOpenDetail(id) {
    try {
      const fresh = await listar(`monitoramento/transfers/${id}`);
      setDetailTransfer(fresh);
    } catch {
      showToast('Não foi possível abrir o transfer.');
    }
  }

  const selectedDriverName = drivers.find((d) => d.id === selectedDriverId)?.name ?? 'Motorista';
  const dateLabel = formatDateLabel(selectedDate);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className="mon-page">
      <Toast messages={toasts} onDismiss={dismissToast} />

      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
          <span className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
            <i className="fas fa-satellite-dish"></i>
          </span>
          Monitoramento de Transfer
        </h1>
        <div className="flex items-center gap-3 flex-wrap">
          {lastLoadedAt && (
            <span className="mon-refresh-state">
              Atualizado às {lastLoadedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              {refreshing ? ' · sincronizando…' : ''}
            </span>
          )}
          <button
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors disabled:opacity-50"
            onClick={() => loadTransfers()}
            disabled={loading}
          >
            <i className="fas fa-sync-alt"></i> Atualizar
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="mon-filters">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Data</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Motorista</label>
          <select
            value={selectedDriverId ?? ''}
            onChange={(e) => setSelectedDriverId(e.target.value ? Number(e.target.value) : null)}
            disabled={drivers.length === 0}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:opacity-50"
          >
            {drivers.length === 0
              ? <option value="">Nenhum motorista nesta data</option>
              : drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.count} {d.count === 1 ? 'corrida' : 'corridas'})
                  </option>
                ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            disabled={dayTransfers.length === 0}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:opacity-50"
          >
            {Object.entries(FILTER_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label} ({statusCounts[key]})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Conteúdo principal */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500 gap-3">
          <i className="fas fa-spinner fa-spin text-indigo-500 text-xl"></i>
          <span>Carregando transfers…</span>
        </div>
      ) : loadError ? (
        <div className="flex flex-col items-center py-20 gap-3 text-slate-500">
          <i className="fas fa-exclamation-triangle text-rose-400 text-2xl"></i>
          <p>{loadError}</p>
          <button
            onClick={() => loadTransfers()}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
          >
            Tentar novamente
          </button>
        </div>
      ) : (
        <div className="mon-workspace">
          {/* Painel lateral */}
          <aside className="mon-list-panel">
            <div className="mon-list-heading">
              <div>
                <h2>{selectedDriverName}</h2>
                <span>
                  {filteredTransfers.length}/{dayTransfers.length}{' '}
                  {dayTransfers.length === 1 ? 'corrida' : 'corridas'} · {dateLabel}
                  {selectedIds.length > 0 ? ` · ${selectedIds.length} selecionada(s)` : ''}
                </span>
              </div>
              {filteredTransfers.length > 0 && (
                <div className="mon-selection-actions">
                  <button onClick={selectAll} disabled={selectedIds.length === filteredTransfers.length}>Todas</button>
                  <button onClick={clearAll}  disabled={selectedIds.length === 0}>Limpar</button>
                </div>
              )}
            </div>

            {filteredTransfers.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-slate-400">
                {dayTransfers.length === 0
                  ? 'Nenhuma corrida agendada para este motorista nesta data.'
                  : 'Nenhuma corrida corresponde ao filtro selecionado.'}
              </div>
            ) : (
              <div className="mon-driver-list">
                {filteredTransfers.map((t) => {
                  const status   = getTripStatus(t);
                  const alerts   = getTripAlerts(t);
                  const selected = selectedIds.includes(t.id);
                  const idx      = dayTransfers.findIndex((x) => x.id === t.id);
                  const color    = getBookingMapColor(idx + 1);
                  const wps      = waypointsByTransfer.get(t.id) ?? [];
                  const sequence = wps.length > 0
                    ? wps.map((_, wi) => wi === 0 ? `${idx + 1}A` : wi === wps.length - 1 ? `${idx + 1}B` : `${idx + 1}P${wi}`).join(' → ')
                    : '–';

                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`mon-driver-row ${selected ? 'selected' : ''}`}
                      onClick={() => toggleSelection(t.id)}
                    >
                      <span className={`mon-status-dot ${STATUS_CLASS[status]}`} />
                      <div className="mon-driver-main">
                        <strong className="mon-driver-row-title">
                          <span>
                            {String(idx + 1).padStart(2, '0')} · {formatTime(getPickupTime(t)?.toISOString())} · #{t.id}
                          </span>
                          <button
                            type="button"
                            className="mon-icon-btn"
                            title="Abrir transfer"
                            aria-label={`Abrir transfer #${t.id}`}
                            onClick={(e) => { e.stopPropagation(); void handleOpenDetail(t.id); }}
                          >
                            <i className="fas fa-external-link-alt" style={{ fontSize: '11px' }}></i>
                          </button>
                        </strong>
                        <small>{(() => {
                            const p = (t.rotas || []).find((r) => r.grupoRota === 'pickup');
                            const d = (t.rotas || []).find((r) => r.grupoRota === 'dropoff');
                            return `${p?.endereco || p?.cidade || '–'} → ${d?.endereco || d?.cidade || '–'}`;
                          })()}</small>
                        <div className="mon-driver-footer">
                          <span className={`mon-status-badge ${STATUS_CLASS[status]}`}>
                            {STATUS_LABELS[status]}
                          </span>
                          <span
                            className="mon-seq-badge"
                            style={{ borderColor: color, color }}
                          >
                            {sequence}
                          </span>
                          {alerts.length > 0 && (
                            <span className="mon-alert-icon" title={alerts[0].message}>
                              <i className="fas fa-exclamation-triangle"></i>
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Timeline de checkpoints */}
            {selectedTransfer && (
              <div className="mon-checkpoint-panel">
                <div className="mon-checkpoint-header">
                  <div className="flex items-center gap-2">
                    <strong>Transfer #{selectedTransfer.id}</strong>
                    <button
                      type="button"
                      className="mon-icon-btn"
                      onClick={() => void handleOpenDetail(selectedTransfer.id)}
                    >
                      <i className="fas fa-external-link-alt" style={{ fontSize: '11px' }}></i>
                    </button>
                  </div>
                  {!hasRealCheckpoints && (
                    <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-semibold">
                      Roteiro esperado
                    </span>
                  )}
                </div>
                <div className="mon-timeline">
                  {(selectedTransfer.checkpoints || []).map((cp) => {
                    const evidenceUrls = collectEvidenceUrls(cp.evidence);
                    return (
                    <div
                      key={cp.id}
                      className={`mon-timeline-item ${cp.occurredAt ? 'completed' : ''}`}
                    >
                      <span className="mon-timeline-dot" />
                      <div className="mon-timeline-body">
                        <div className="mon-timeline-head">
                          <strong>{cp.label}</strong>
                          <button
                            type="button"
                            className="mon-icon-btn"
                            title="Editar checkpoint"
                            onClick={() => setEditCheckpoint({
                              id: cp.id,
                              transferId: selectedTransfer.id,
                              label: cp.label || '',
                              occurredAt: cp.occurredAt ? cp.occurredAt.slice(0, 16) : '',
                              lat: cp.lat ?? '',
                              lon: cp.lon ?? '',
                            })}
                          >
                            <i className="fas fa-pen" style={{ fontSize: '10px' }} />
                          </button>
                        </div>
                        <small>{formatDateTime(cp.occurredAt)}</small>
                        {evidenceUrls.length > 0 && (
                          <div className="mon-evidence-row">
                            {evidenceUrls.map((url, idx) => (
                              <EvidenceThumb
                                key={`${cp.id}-${idx}`}
                                url={url}
                                alt={`Evidência ${idx + 1}`}
                                onClick={() => abrirEvidencias(evidenceUrls, idx)}
                              />
                            ))}
                          </div>
                        )}
                        {typeof cp.accuracy === 'number' && (
                          <span className="mon-timeline-evidence">
                            GPS {Math.round(cp.accuracy)} m
                          </span>
                        )}
                      </div>
                    </div>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>

          {/* Mapa */}
          <div className="mon-map-shell">
            <MonitoringMap
              dayTransfers={dayTransfers}
              waypointsByTransfer={waypointsByTransfer}
              polylinesByTransfer={polylinesByTransfer}
              trajectories={trajectories}
              driverPositions={driverPositions}
              selectedIds={selectedIds}
              onOpenTransfer={(id) => void handleOpenDetail(id)}
              loading={mapLoading}
              error={mapError}
            />
          </div>
        </div>
      )}

      {dayTransfers.length > 0 && (
        <p className="mon-legend">
          Cada corrida tem cor própria no mapa. Selecione uma ou mais na lista — use{' '}
          <strong>Todas</strong> ou <strong>Limpar</strong> no topo. Com uma única selecionada,
          a timeline de checkpoints aparece abaixo da lista.
        </p>
      )}

      {/* Modal de detalhe */}
      {detailTransfer && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={() => setDetailTransfer(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="text-lg font-bold text-slate-800">
                Transfer #{detailTransfer.id}
              </h3>
              <button
                onClick={() => setDetailTransfer(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm text-slate-700">
              <dl className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-xs font-bold text-slate-400 uppercase">Passageiro</dt>
                  <dd className="font-semibold mt-0.5">{detailTransfer.passageiro?.nome ?? '–'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-slate-400 uppercase">Motorista</dt>
                  <dd className="font-semibold mt-0.5">{detailTransfer.motorista?.nome ?? '–'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-slate-400 uppercase">Data / Hora</dt>
                  <dd className="font-semibold mt-0.5">{formatDateTime(detailTransfer.dataHora)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-slate-400 uppercase">Status</dt>
                  <dd className="mt-0.5">
                    <span className={`mon-status-badge ${STATUS_CLASS[getTripStatus(detailTransfer)]}`}>
                      {STATUS_LABELS[getTripStatus(detailTransfer)]}
                    </span>
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs font-bold text-slate-400 uppercase">Partida</dt>
                  <dd className="font-semibold mt-0.5">{(detailTransfer.rotas||[]).find(r=>r.grupoRota==='pickup')?.endereco??'–'}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs font-bold text-slate-400 uppercase">Destino</dt>
                  <dd className="font-semibold mt-0.5">{(detailTransfer.rotas||[]).find(r=>r.grupoRota==='dropoff')?.endereco??'–'}</dd>
                </div>
                {(detailTransfer.rotas||[]).filter(r=>r.grupoRota==='stopping_point').length > 0 && (
                  <div className="col-span-2">
                    <dt className="text-xs font-bold text-slate-400 uppercase mb-1">Paradas</dt>
                    {[...(detailTransfer.rotas||[])].filter(r=>r.grupoRota==='stopping_point')
                      .sort((a,b)=>(a.ordem??0)-(b.ordem??0))
                      .map((r,i)=>(
                        <dd key={r.id} className="font-semibold">{i+1}. {r.endereco}</dd>
                      ))}
                  </div>
                )}
              </dl>

              {detailTransfer.checkpoints?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase mb-3">Timeline de Checkpoints</h4>
                  <div className="mon-timeline">
                    {detailTransfer.checkpoints.map((cp) => (
                      <div
                        key={cp.id}
                        className={`mon-timeline-item ${cp.occurredAt ? 'completed' : ''}`}
                      >
                        <span className="mon-timeline-dot" />
                        <div>
                          <strong>{cp.label}</strong>
                          <small>{formatDateTime(cp.occurredAt)}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="p-4 border-t">
              <button
                onClick={() => setDetailTransfer(null)}
                className="w-full py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold text-sm hover:bg-slate-200 transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {evidenceModal.urls.length > 0 && (
        <div
          className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
          onClick={() => setEvidenceModal({ urls: [], index: 0 })}
        >
          <div className="mon-evidence-modal" onClick={(e) => e.stopPropagation()}>
            <EvidenceThumb
              url={evidenceModal.urls[evidenceModal.index]}
              alt="Evidência ampliada"
            />
            <div className="mon-evidence-modal-actions">
              <button
                type="button"
                disabled={evidenceModal.index <= 0}
                onClick={() => setEvidenceModal((m) => ({ ...m, index: m.index - 1 }))}
              >
                <i className="fas fa-chevron-left" />
              </button>
              <span>{evidenceModal.index + 1} / {evidenceModal.urls.length}</span>
              <button
                type="button"
                disabled={evidenceModal.index >= evidenceModal.urls.length - 1}
                onClick={() => setEvidenceModal((m) => ({ ...m, index: m.index + 1 }))}
              >
                <i className="fas fa-chevron-right" />
              </button>
            </div>
          </div>
        </div>
      )}

      {editCheckpoint && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={() => setEditCheckpoint(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-slate-800 mb-4">Editar checkpoint</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Rótulo</label>
                <input
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  value={editCheckpoint.label}
                  onChange={(e) => setEditCheckpoint((c) => ({ ...c, label: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Data/hora</label>
                <input
                  type="datetime-local"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  value={editCheckpoint.occurredAt}
                  onChange={(e) => setEditCheckpoint((c) => ({ ...c, occurredAt: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    value={editCheckpoint.lat}
                    onChange={(e) => setEditCheckpoint((c) => ({ ...c, lat: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    value={editCheckpoint.lon}
                    onChange={(e) => setEditCheckpoint((c) => ({ ...c, lon: e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                type="button"
                className="flex-1 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold"
                onClick={() => setEditCheckpoint(null)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="flex-1 py-2 rounded-lg bg-indigo-600 text-white font-semibold disabled:opacity-50"
                disabled={salvandoCheckpoint}
                onClick={() => void salvarCheckpointEditado()}
              >
                {salvandoCheckpoint ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}