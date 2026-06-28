import EnderecoPlacesInput from '../../components/EnderecoPlacesInput';
import MapaRotaReserva from '../../components/MapaRotaReserva';
import FlightLookupPanel from '../../components/reservas/FlightLookupPanel';
import { INPUT } from '../../components/reservas/constants';
import { CORES_PONTO_ROTA, rotuloMarcadorMapa } from '../../components/reservas/rotaCores';
import { getConfigTipoTransfer } from './transferTypesConfig';

function CardEndereco({
  tipoPonto, badge, titulo, grupo, form, onRotaChange, onRotaEndereco, placeholder, required, cfgVoo, vooTitulo,
  optsMarcador,
}) {
  const rota = form[grupo] || {};
  const cores = CORES_PONTO_ROTA[tipoPonto] || CORES_PONTO_ROTA.pickup;
  const marcador = badge || rotuloMarcadorMapa(tipoPonto, 0, optsMarcador || { perna: 'ida', roundTrip: false });

  return (
    <div className={`p-4 rounded-xl border ${cores.border}`}>
      <label className={`block text-xs font-bold uppercase tracking-wider ${cores.titulo} mb-2`}>
        <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full ${cores.badge} text-white text-[10px] mr-2`}>{marcador}</span>
        {titulo} {required && <span className="text-rose-500">*</span>}
      </label>
      <EnderecoPlacesInput
        value={rota.endereco || ''}
        onChange={(dados) => onRotaEndereco(grupo, dados)}
        placeholder={placeholder}
        className={INPUT}
        required={required}
        showAirportPicker
      />
      <div className="mt-3">
        <label className="block text-xs font-medium text-slate-600 mb-1">Data/hora embarque</label>
        <input
          type="datetime-local"
          value={rota.horarioEmbarque || ''}
          onChange={(e) => onRotaChange(grupo, 'horarioEmbarque', e.target.value)}
          className={INPUT}
        />
      </div>
      {cfgVoo && (
        <FlightLookupPanel
          titulo={vooTitulo || 'Informações do voo'}
          rota={rota}
          enderecoHint={rota.endereco || ''}
          onRotaChange={(field, value) => onRotaChange(grupo, field, value)}
          inputClassName={INPUT}
        />
      )}
    </div>
  );
}

export default function TransferFormItinerario({
  form,
  tipoServico,
  onRotaChange,
  onRotaEndereco,
  onParadaEndereco,
  onAdicionarParada,
  onRemoverParada,
  pontosMapa,
  onDistanciaCalculada,
}) {
  const cfg = getConfigTipoTransfer(tipoServico);
  const roundTrip = !!cfg.pernaVolta;
  const optsMarcador = (perna) => ({ perna, roundTrip });

  return (
    <div className="pt-6 border-t border-slate-100 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider">Itinerário</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">{cfg.descricao}</p>
        </div>
        {cfg.paradas && (
          <button type="button" onClick={onAdicionarParada} disabled={form.paradas.length >= 5}
            className="gradient-btn text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 disabled:opacity-40 shrink-0">
            <i className="fas fa-plus"></i> Parada
          </button>
        )}
      </div>

      <div className="space-y-4">
        {cfg.pernaVolta && (
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Perna de ida</p>
        )}

        <CardEndereco
          tipoPonto="pickup"
          optsMarcador={optsMarcador('ida')}
          titulo={cfg.pickupRotulo}
          grupo="pickup"
          form={form}
          onRotaChange={onRotaChange}
          onRotaEndereco={onRotaEndereco}
          placeholder="Endereço de embarque..."
          required
          cfgVoo={cfg.vooPickup}
          vooTitulo="Voo de chegada (ida)"
        />

        {cfg.paradas && form.paradas.map((parada, indice) => (
          <div key={indice} className="p-4 rounded-xl border border-amber-100 bg-amber-50/40">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-amber-600 mb-2">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] mr-2">{indice + 1}</span>
                  Parada {indice + 1}
                </label>
                <EnderecoPlacesInput
                  value={parada.endereco}
                  onChange={(dados) => onParadaEndereco(indice, dados)}
                  placeholder="Endereço da parada..."
                  className={INPUT}
                  showAirportPicker
                />
              </div>
              <button type="button" onClick={() => onRemoverParada(indice)} className="mt-6 p-2.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors shrink-0">
                <i className="fas fa-trash-alt"></i>
              </button>
            </div>
          </div>
        ))}

        <CardEndereco
          tipoPonto="dropoff"
          optsMarcador={optsMarcador('ida')}
          titulo={cfg.dropoffRotulo}
          grupo="dropoff"
          form={form}
          onRotaChange={onRotaChange}
          onRotaEndereco={onRotaEndereco}
          placeholder="Endereço de desembarque..."
          required={!['per_hour', 'disposicao'].includes(tipoServico)}
          cfgVoo={cfg.vooDropoff}
          vooTitulo="Voo de saída (ida)"
        />

        {cfg.pernaVolta && (
          <>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 pt-2">Perna de volta</p>
            <CardEndereco
              tipoPonto="pickup"
              optsMarcador={optsMarcador('volta')}
              titulo={cfg.voltaPickupRotulo}
              grupo="returnPickup"
              form={form}
              onRotaChange={onRotaChange}
              onRotaEndereco={onRotaEndereco}
              placeholder="Endereço de embarque (volta)..."
              required={false}
              cfgVoo={cfg.vooVoltaPickup}
              vooTitulo="Voo de chegada (volta)"
            />
            <CardEndereco
              tipoPonto="dropoff"
              optsMarcador={optsMarcador('volta')}
              titulo={cfg.voltaDropoffRotulo}
              grupo="returnDropoff"
              form={form}
              onRotaChange={onRotaChange}
              onRotaEndereco={onRotaEndereco}
              placeholder="Aeroporto ou destino final (volta)..."
              required={false}
              cfgVoo={cfg.vooVoltaDropoff}
              vooTitulo="Voo de saída (volta)"
            />
          </>
        )}
      </div>

      {cfg.mapa && (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          <MapaRotaReserva pontos={pontosMapa} onDistanciaCalculada={onDistanciaCalculada} layout="full" />
        </div>
      )}
    </div>
  );
}

export function TransferFormExtras({ form, tipoServico, onChange, INPUT_CLASS = INPUT }) {
  const cfg = getConfigTipoTransfer(tipoServico);
  if (!cfg.extras?.length) return null;

  return (
    <div className="pt-6 border-t border-slate-100 space-y-4">
      <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider">Detalhes do serviço</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {cfg.extras.includes('shuttle') && (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Rota / linha do shuttle</label>
              <input type="text" value={form.shuttleRota} onChange={(e) => onChange('shuttleRota', e.target.value)} placeholder="Ex: GIG → Zona Sul — manhã" className={INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Horário / janela do shuttle</label>
              <input type="text" value={form.shuttleHorario} onChange={(e) => onChange('shuttleHorario', e.target.value)} placeholder="Ex: 10h–11h ou saída 14:00" className={INPUT_CLASS} />
            </div>
          </>
        )}
        {cfg.extras.includes('cruise') && (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Terminal / porto</label>
              <input type="text" value={form.terminalPorto} onChange={(e) => onChange('terminalPorto', e.target.value)} placeholder="Ex: Terminal de Passageiros — Santos" className={INPUT_CLASS} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Navio / cruzeiro</label>
              <input type="text" value={form.navioCruzeiro} onChange={(e) => onChange('navioCruzeiro', e.target.value)} placeholder="Ex: MSC Seaview" className={INPUT_CLASS} />
            </div>
          </>
        )}
        {cfg.extras.includes('roundTripPreco') && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Valor da volta (R$) — opcional</label>
            <input type="number" step="0.01" min="0" value={form.valorVoltaReais} onChange={(e) => onChange('valorVoltaReais', e.target.value)} placeholder="Deixe vazio para usar o mesmo cálculo da ida" className={INPUT_CLASS} />
          </div>
        )}
      </div>
    </div>
  );
}
