import { useEffect, useRef, useState } from 'react';
import { calcularRotaRodoviaria, calcularRotasPorPernas, geocodificarEndereco } from '../utils/rotaDistancia';
import {
  agruparPontosPorPerna,
  CORES_PONTO_ROTA,
  CORES_TRAJETO_PERNA,
  isRoundTripPontos,
  rotuloMarcadorMapa,
  rotuloTipoPonto,
  tituloPerna,
} from './reservas/rotaCores';

const CENTRO_PADRAO = [-22.9068, -43.1729];

function criarMarcador(cor, rotulo) {
  if (!window.L) return null;
  return window.L.divIcon({
    className: '',
    html: `<span style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:${cor};color:#fff;font-size:11px;font-weight:700;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.25)">${rotulo}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function indiceParadaAte(pontos, index) {
  return pontos.slice(0, index).filter((p) => p.tipo === 'stopping_point').length;
}

function corMarcadorPonto(ponto, roundTrip) {
  if (roundTrip && ponto.perna === 'volta') {
    if (ponto.tipo === 'pickup') return CORES_TRAJETO_PERNA.volta.hex;
    if (ponto.tipo === 'dropoff') return '#9333ea';
  }
  return CORES_PONTO_ROTA[ponto.tipo]?.hex || '#6366f1';
}

function iconeTipoPonto(ponto, indiceParada, roundTrip) {
  const rotulo = rotuloMarcadorMapa(ponto.tipo, indiceParada, { perna: ponto.perna, roundTrip });
  const cor = corMarcadorPonto(ponto, roundTrip);
  return (
    <span
      className="inline-flex items-center justify-center w-6 h-6 rounded-full text-white text-[10px] font-bold shrink-0"
      style={{ backgroundColor: cor }}
    >
      {rotulo}
    </span>
  );
}

function LinhaLegendaTrajeto({ perna }) {
  const cfg = CORES_TRAJETO_PERNA[perna];
  return (
    <span className="flex items-center gap-1.5">
      <svg width="22" height="6" aria-hidden="true" className="shrink-0">
        <line
          x1="0"
          y1="3"
          x2="22"
          y2="3"
          stroke={cfg.hex}
          strokeWidth="3"
          strokeDasharray={cfg.dash ? '5 4' : undefined}
        />
      </svg>
      {cfg.legenda}
    </span>
  );
}

export default function MapaRotaReserva({ pontos = [], onDistanciaCalculada, layout = 'default' }) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const camadasRef = useRef([]);
  const onDistanciaRef = useRef(onDistanciaCalculada);

  const [pontosResolvidos, setPontosResolvidos] = useState([]);
  const [rota, setRota] = useState({
    pernas: [],
    segmentos: [],
    kmTotal: null,
    kmIda: null,
    kmVolta: null,
    fonte: null,
  });
  const [carregando, setCarregando] = useState(false);
  const [calculandoRota, setCalculandoRota] = useState(false);

  useEffect(() => {
    onDistanciaRef.current = onDistanciaCalculada;
  }, [onDistanciaCalculada]);

  const chavePontos = pontos.map((p) => `${p.perna}|${p.tipo}|${p.rotulo}|${p.endereco}|${p.lat}|${p.lon}`).join(';;');

  useEffect(() => {
    let cancelado = false;

    async function resolverPontos() {
      if (pontos.length === 0) {
        setPontosResolvidos([]);
        return;
      }

      setCarregando(true);
      const resolvidos = [];

      for (const ponto of pontos) {
        if (cancelado) return;

        if (ponto.lat != null && ponto.lon != null) {
          resolvidos.push({ ...ponto, lat: Number(ponto.lat), lon: Number(ponto.lon) });
          continue;
        }

        if (ponto.endereco?.trim()) {
          const coords = await geocodificarEndereco(ponto.endereco);
          if (coords) {
            resolvidos.push({ ...ponto, lat: coords.lat, lon: coords.lon });
          }
        }
      }

      if (!cancelado) {
        setPontosResolvidos(resolvidos);
        setCarregando(false);
      }
    }

    resolverPontos();
    return () => { cancelado = true; };
  }, [chavePontos]);

  useEffect(() => {
    let cancelado = false;

    async function carregarRota() {
      const grupos = agruparPontosPorPerna(pontosResolvidos);
      if (grupos.length === 0 || pontosResolvidos.length < 2) {
        setRota({
          pernas: [],
          segmentos: [],
          kmTotal: null,
          kmIda: null,
          kmVolta: null,
          fonte: null,
        });
        return;
      }

      setCalculandoRota(true);
      setRota({
        pernas: [],
        segmentos: [],
        kmTotal: null,
        kmIda: null,
        kmVolta: null,
        fonte: null,
      });

      try {
        let resultado;
        if (grupos.length > 1) {
          resultado = await calcularRotasPorPernas(grupos);
        } else {
          const unica = await calcularRotaRodoviaria(grupos[0].pontos);
          resultado = {
            pernas: [{
              perna: 'ida',
              pontos: grupos[0].pontos,
              polyline: unica.polyline,
              segmentos: unica.segmentos.map((seg, index) => ({
                ...seg,
                perna: 'ida',
                dePonto: grupos[0].pontos[index],
                paraPonto: grupos[0].pontos[index + 1],
              })),
              kmTotal: unica.kmTotal,
              fonte: unica.fonte,
            }],
            segmentos: unica.segmentos.map((seg, index) => ({
              ...seg,
              perna: 'ida',
              dePonto: grupos[0].pontos[index],
              paraPonto: grupos[0].pontos[index + 1],
            })),
            kmTotal: unica.kmTotal,
            kmIda: unica.kmTotal,
            kmVolta: null,
            fonte: unica.fonte,
          };
        }
        if (cancelado) return;
        setRota(resultado);
        onDistanciaRef.current?.(resultado.kmTotal, resultado.segmentos);
      } finally {
        if (!cancelado) setCalculandoRota(false);
      }
    }

    carregarRota();
    return () => { cancelado = true; };
  }, [pontosResolvidos]);

  const roundTrip = isRoundTripPontos(pontosResolvidos);

  useEffect(() => {
    if (!mapRef.current || !window.L) return undefined;

    if (!mapInstance.current) {
      mapInstance.current = window.L.map(mapRef.current, {
        scrollWheelZoom: true,
        zoomControl: true,
      }).setView(CENTRO_PADRAO, 11);

      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(mapInstance.current);
    }

    camadasRef.current.forEach((camada) => camada.remove());
    camadasRef.current = [];

    let indiceParada = 0;
    pontosResolvidos.forEach((ponto) => {
      const paradaIdx = ponto.tipo === 'stopping_point' ? indiceParada : 0;
      const rotulo = rotuloMarcadorMapa(ponto.tipo, paradaIdx, { perna: ponto.perna, roundTrip });
      if (ponto.tipo === 'stopping_point') indiceParada += 1;

      const icone = criarMarcador(corMarcadorPonto(ponto, roundTrip), rotulo);
      if (!icone) return;

      const marcador = window.L.marker([ponto.lat, ponto.lon], { icon: icone })
        .bindPopup(`<strong>${ponto.rotulo || rotuloTipoPonto(ponto, paradaIdx)}</strong><br>${ponto.endereco || ''}`)
        .addTo(mapInstance.current);
      camadasRef.current.push(marcador);
    });

    const bounds = [];
    (rota.pernas || []).forEach((pernaRota) => {
      const cfgTrajeto = CORES_TRAJETO_PERNA[pernaRota.perna] || CORES_TRAJETO_PERNA.ida;
      const linhaTracejada = pernaRota.fonte !== 'osrm';

      if (pernaRota.polyline?.length >= 2) {
        const linha = window.L.polyline(pernaRota.polyline, {
          color: cfgTrajeto.hex,
          weight: 5,
          opacity: 0.85,
          dashArray: linhaTracejada ? '10 8' : cfgTrajeto.dash,
        }).addTo(mapInstance.current);
        camadasRef.current.push(linha);
        bounds.push(...pernaRota.polyline);
      }
    });

    if (bounds.length >= 2) {
      mapInstance.current.fitBounds(bounds, { padding: [48, 48] });
    } else if (pontosResolvidos.length === 1) {
      mapInstance.current.setView([pontosResolvidos[0].lat, pontosResolvidos[0].lon], 14);
    } else {
      mapInstance.current.setView(CENTRO_PADRAO, 11);
    }

    const timer = window.setTimeout(() => mapInstance.current?.invalidateSize(), 150);
    return () => window.clearTimeout(timer);
  }, [pontosResolvidos, rota, roundTrip]);

  const alturaMapa = layout === 'full' ? 'h-[360px]' : 'h-[420px]';

  return (
    <div className="transfer-mapa-panel">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-b border-slate-100 bg-slate-50/80">
        <div className="flex items-center gap-2">
          <i className="fas fa-map-marked-alt text-indigo-600"></i>
          <h4 className="text-sm font-bold text-slate-800">Mapa da rota</h4>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
          {Object.entries(CORES_PONTO_ROTA).map(([tipo, cfg]) => (
            <span key={tipo} className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cfg.hex }}></span>
              {cfg.legenda}
            </span>
          ))}
          {roundTrip && (
            <>
              <span className="hidden sm:inline text-slate-300">|</span>
              <LinhaLegendaTrajeto perna="ida" />
              <LinhaLegendaTrajeto perna="volta" />
            </>
          )}
        </div>
      </div>

      <div className="relative bg-slate-100">
        <div ref={mapRef} className={`transfer-mapa ${alturaMapa} w-full z-0`} />
        {carregando && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center text-sm text-slate-600 z-10">
            <i className="fas fa-spinner fa-spin mr-2"></i> Localizando endereços...
          </div>
        )}
        {!carregando && calculandoRota && (
          <div className="absolute top-3 left-3 bg-white/90 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-600 z-10 shadow-sm">
            <i className="fas fa-spinner fa-spin mr-2"></i> Calculando trajeto...
          </div>
        )}
        {!carregando && pontosResolvidos.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-500 z-10 pointer-events-none px-6 text-center">
            Informe partida e destino para visualizar o itinerário
          </div>
        )}
      </div>

      {pontosResolvidos.length >= 2 && rota.segmentos.length > 0 && (
        <div className="border-t border-slate-100">
          <div className="px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <i className="fas fa-route text-indigo-600"></i>
              <h4 className="text-sm font-bold text-slate-800">Distâncias do trajeto</h4>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {rota.fonte === 'osrm'
                ? 'Trajeto rodoviário (OpenStreetMap / OSRM)'
                : '(estimativa em linha reta × fator viário)'}
              {roundTrip && ' · Ida e volta calculadas em pernas separadas'}
            </p>
          </div>

          <div className="overflow-x-auto">
            {(rota.pernas || [{ perna: 'ida', segmentos: rota.segmentos, kmTotal: rota.kmTotal }]).map((bloco) => {
              const cfgTrajeto = CORES_TRAJETO_PERNA[bloco.perna] || CORES_TRAJETO_PERNA.ida;
              const segmentos = bloco.segmentos || rota.segmentos.filter((s) => s.perna === bloco.perna);

              return (
                <div key={bloco.perna}>
                  {roundTrip && (
                    <div
                      className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider flex items-center justify-between"
                      style={{ backgroundColor: `${cfgTrajeto.hex}14`, color: cfgTrajeto.hex }}
                    >
                      <span>{tituloPerna(bloco.perna)}</span>
                      <span>{bloco.kmTotal != null ? `${bloco.kmTotal} km` : '—'}</span>
                    </div>
                  )}

                  <table className="w-full text-sm">
                    {!roundTrip && (
                      <thead>
                        <tr className="bg-white text-slate-500 uppercase text-[11px] tracking-wider border-b border-slate-100">
                          <th className="px-5 py-3 text-left font-semibold w-[42%]">De</th>
                          <th className="px-3 py-3 text-center font-semibold w-[6%]"></th>
                          <th className="px-5 py-3 text-left font-semibold w-[42%]">Para</th>
                          <th className="px-5 py-3 text-right font-semibold w-[10%]">Distância</th>
                        </tr>
                      </thead>
                    )}
                    <tbody>
                      {segmentos.map((seg, i) => {
                        const dePonto = seg.dePonto;
                        const paraPonto = seg.paraPonto;
                        const pontosPerna = bloco.pontos || [];
                        const deIdx = dePonto ? pontosPerna.indexOf(dePonto) : i;
                        const paraIdx = paraPonto ? pontosPerna.indexOf(paraPonto) : i + 1;
                        const deParadaIdx = dePonto ? indiceParadaAte(pontosPerna, Math.max(0, deIdx)) : 0;
                        const paraParadaIdx = paraPonto ? indiceParadaAte(pontosPerna, Math.max(0, paraIdx)) : 0;

                        return (
                          <tr key={`${bloco.perna}-${i}`} className="border-b border-slate-50 table-row-highlight">
                            <td className="px-5 py-4 align-top">
                              <div className="flex items-start gap-2">
                                {dePonto && iconeTipoPonto(dePonto, deParadaIdx, roundTrip)}
                                <div>
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    {dePonto ? rotuloTipoPonto(dePonto, deParadaIdx) : seg.de}
                                  </p>
                                  <p className="text-slate-700 font-medium leading-snug">{dePonto?.endereco || seg.de}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-4 text-center text-slate-300 align-middle">
                              <i className="fas fa-long-arrow-alt-right"></i>
                            </td>
                            <td className="px-5 py-4 align-top">
                              <div className="flex items-start gap-2">
                                {paraPonto && iconeTipoPonto(paraPonto, paraParadaIdx, roundTrip)}
                                <div>
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    {paraPonto ? rotuloTipoPonto(paraPonto, paraParadaIdx) : seg.para}
                                  </p>
                                  <p className="text-slate-700 font-medium leading-snug">{paraPonto?.endereco || seg.para}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-4 text-right align-middle">
                              <span
                                className="inline-flex items-center px-3 py-1 rounded-full font-bold text-sm border"
                                style={{
                                  backgroundColor: `${cfgTrajeto.hex}12`,
                                  color: cfgTrajeto.hex,
                                  borderColor: `${cfgTrajeto.hex}33`,
                                }}
                              >
                                {seg.km} km
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>

          <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 space-y-2">
            {roundTrip && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center justify-between rounded-xl px-4 py-3 border border-indigo-100 bg-indigo-50/60">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">Subtotal ida</span>
                  <span className="font-bold text-indigo-800">{rota.kmIda != null ? `${rota.kmIda} km` : '—'}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl px-4 py-3 border border-violet-100 bg-violet-50/60">
                  <span className="text-xs font-bold uppercase tracking-wider text-violet-700">Subtotal volta</span>
                  <span className="font-bold text-violet-800">{rota.kmVolta != null ? `${rota.kmVolta} km` : '—'}</span>
                </div>
              </div>
            )}
            <div className="flex items-center justify-between px-1">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700">Distância total estimada</p>
              <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-slate-800 text-white font-bold text-base shadow-sm">
                {rota.kmTotal != null ? `${rota.kmTotal} km` : '—'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
