const STATUS_LABELS = {
  on_time: 'No horário',
  delayed: 'Atrasado',
  unknown: 'Indisponível',
};

function FlightRouteDisplay({ route }) {
  if (!route?.length) return <span>-</span>;
  if (route.length < 2) return <span>{route[0]}</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {route.map((airport, index) => (
        <span key={`${airport}-${index}`} className="inline-flex items-center gap-1">
          <span className="font-semibold">{airport}</span>
          {index < route.length - 1 ? <span className="text-slate-400">→</span> : null}
        </span>
      ))}
    </span>
  );
}

function cardClass(status, extra = '') {
  const base = 'rounded-xl border p-4 text-sm';
  const byStatus = {
    on_time: 'border-emerald-200 bg-emerald-50/60',
    delayed: 'border-amber-200 bg-amber-50/60',
    unknown: 'border-slate-200 bg-slate-50/80',
    error: 'border-rose-200 bg-rose-50/60',
    warning: 'border-amber-200 bg-amber-50/40',
    loading: 'border-slate-200 bg-slate-50/80',
  };
  return `${base} ${byStatus[status] || byStatus.unknown} ${extra}`.trim();
}

export default function FlightInfoCard({
  flightCode,
  airline,
  result,
  loading = false,
  error = null,
  missingDate = false,
}) {
  if (!flightCode?.trim()) {
    return <p className="text-xs text-slate-400 mt-2">Nenhum voo informado.</p>;
  }

  if (missingDate) {
    return (
      <div className={cardClass('warning', 'mt-3')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-slate-800">{flightCode}</strong>
          <span className="text-xs text-amber-700">{airline || 'Companhia não informada'}</span>
        </div>
        <p className="text-xs text-amber-700 mt-2">Informe a data do voo para consultar na Amadeus.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={cardClass('loading', 'mt-3')}>
        <span className="text-slate-600"><i className="fas fa-spinner fa-spin mr-2"></i>Consultando {flightCode}...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={cardClass('error', 'mt-3')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-slate-800">{flightCode}</strong>
          <span className="text-xs text-slate-500">{airline || 'Sem companhia'}</span>
        </div>
        <p className="text-xs text-rose-700 mt-2">{error}</p>
      </div>
    );
  }

  if (!result) {
    return (
      <div className={cardClass('unknown', 'mt-3')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-slate-800">{flightCode}</strong>
          <span className="text-xs text-slate-500">{airline || 'Sem companhia'}</span>
        </div>
        <p className="text-xs text-slate-500 mt-2">Clique em &quot;Consultar voo&quot; para buscar o status na Amadeus.</p>
      </div>
    );
  }

  return (
    <div className={cardClass(result.status, 'mt-3 space-y-3')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-slate-800">{result.airline}</strong>
        <span className="text-xs font-mono text-slate-600">{result.flightCode}</span>
        <em className="text-xs not-italic font-semibold text-slate-700">
          {result.statusLabel || STATUS_LABELS[result.status]}
        </em>
      </div>
      <div className="text-slate-700">
        <FlightRouteDisplay route={result.route} />
      </div>
      {result.segmentScoped && result.scopeAirport ? (
        <p className="text-xs text-indigo-600">Trecho considerado até {result.scopeAirport}</p>
      ) : result.stops?.length > 0 ? (
        <p className="text-xs text-slate-500">
          {result.stops.length === 1 ? `1 escala · ${result.stops[0]}` : `${result.stops.length} escalas · ${result.stops.join(', ')}`}
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div>
          <span className="block text-slate-500 mb-0.5">Partida</span>
          <strong className="text-slate-800">{result.departureTime ?? '-'}</strong>
          {result.departureGate ? <span className="block text-slate-500 mt-0.5">Portão {result.departureGate}</span> : null}
        </div>
        <div>
          <span className="block text-slate-500 mb-0.5">Chegada</span>
          <strong className="text-slate-800">{result.arrivalTime ?? '-'}</strong>
        </div>
      </div>
    </div>
  );
}
