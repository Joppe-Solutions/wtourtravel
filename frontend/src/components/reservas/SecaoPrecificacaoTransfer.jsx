import { TIPOS_PRECIFICACAO_TRANSFER } from '../../pages/reservas/calcularPreviaTransfer';
import { getPrecificacoesPermitidas } from '../../pages/reservas/transferTypesConfig';
import TabelaPreviaTransfer from './TabelaPreviaTransfer';
import { INPUT } from './constants';

export default function SecaoPrecificacaoTransfer({
  form,
  cfgServico,
  tarifasTransfer = [],
  previa,
  onChange,
}) {
  const permitidas = getPrecificacoesPermitidas(form.tipoServico);
  const tiposPrecificacao = TIPOS_PRECIFICACAO_TRANSFER.filter((t) => permitidas.includes(t.valor));
  const mostrarValorBase = ['fixed', 'fixed_plus_km'].includes(form.tipoPrecificacao);
  const mostrarValorUnitario = ['per_km', 'per_hour', 'fixed_plus_km'].includes(form.tipoPrecificacao);
  const rotuloValorUnitario = form.tipoPrecificacao === 'per_hour' ? 'Valor por hora (R$)' : 'Valor por km (R$)';

  const tarifasFiltradas = tarifasTransfer.filter((t) => {
    if (t.ativa === false) return false;
    if (t.tipoServicoTransfer && t.tipoServicoTransfer !== '*' && t.tipoServicoTransfer !== form.tipoServico) return false;
    if (t.categoriaVeiculoId && form.categoriaVeiculoId && Number(t.categoriaVeiculoId) !== Number(form.categoriaVeiculoId)) return false;
    return true;
  });

  return (
    <div className="pt-6 border-t border-slate-100 space-y-6">
      <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider">Precificação</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tarifário (opcional)</label>
          <select value={form.tarifaId} onChange={(e) => onChange('tarifaId', e.target.value)} className={INPUT}>
            <option value="">Sem tarifário</option>
            {tarifasFiltradas.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nomeTarifa}{t.zona ? ` — ${t.zona}` : ''}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de precificação</label>
          <select value={form.tipoPrecificacao} onChange={(e) => onChange('tipoPrecificacao', e.target.value)} className={INPUT}>
            {tiposPrecificacao.map((t) => (
              <option key={t.valor} value={t.valor}>{t.rotulo}</option>
            ))}
          </select>
        </div>
        {cfgServico.mapa && (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Distância ida (km)</label>
              <input type="text" readOnly value={form.kmEstimados ? `${form.kmEstimados} km` : '—'} className={`${INPUT} bg-slate-100 text-slate-600 cursor-default`} />
            </div>
            {form.tipoServico === 'round_trip' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Distância volta (km)</label>
                <input type="text" readOnly value={form.kmVoltaEstimados ? `${form.kmVoltaEstimados} km` : '—'} className={`${INPUT} bg-slate-100 text-slate-600 cursor-default`} />
              </div>
            )}
          </>
        )}
        {mostrarValorBase && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Valor base fixo (R$)</label>
            <input type="number" step="0.01" min="0" value={form.valorBase} onChange={(e) => onChange('valorBase', e.target.value)} className={INPUT} />
          </div>
        )}
        {mostrarValorUnitario && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{rotuloValorUnitario}</label>
            <input type="number" step="0.01" min="0" value={form.valorUnitario} onChange={(e) => onChange('valorUnitario', e.target.value)} className={INPUT} />
          </div>
        )}
        {(form.tipoPrecificacao === 'per_hour' || cfgServico.extras?.includes('horas')) && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Horas estimadas</label>
            <input type="number" step="0.5" min="0" value={form.horasEstimadas} onChange={(e) => onChange('horasEstimadas', e.target.value)} className={INPUT} />
          </div>
        )}
      </div>

      <TabelaPreviaTransfer previa={previa} form={form} onAplicarCalculado={() => onChange('aplicarCalculado')} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Valor final (R$)
            {form.valorManual && (
              <span className="ml-2 text-[10px] font-semibold normal-case text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">Ajuste manual</span>
            )}
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={form.valorReais}
            onChange={(e) => onChange('valorReais', e.target.value)}
            className={INPUT}
          />
          <p className="text-xs text-slate-400 mt-1">Use o valor calculado acima ou informe manualmente.</p>
        </div>
      </div>
    </div>
  );
}
